import { BadRequestException, ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { createHash } from 'node:crypto';
import { promises as fs } from 'node:fs';
import { basename, join, resolve, sep } from 'node:path';
import * as sql from '../database/db-types';
import { DatabaseService } from '../database/database.service';
import type { Identity } from '../auth/auth.service';
import { isSuperAdmin } from '../auth/super-admin';

// Server-side, local-file-only evidence intake. This does NOT verify sources, accept
// snapshots, approve knowledge or publish. A second human must verify the original.
// Quản trị không nhập, xác minh nội dung (thiết kế 21/12/2026).
const WRITERS = new Set(['editor', 'admin']);
const REVIEWERS = new Set(['reviewer', 'admin']);
const PUBLISHERS = new Set(['publisher', 'admin']);
const REVIEW_ROOT = resolve(process.cwd(), 'evidence', 'review');
const MAX_FILE = 25 * 1024 * 1024;
function versionId(v: string): number {
  if (!/^[1-9]\d{0,14}$/.test(v) || !Number.isSafeInteger(Number(v))) throw new BadRequestException('ID nội dung không hợp lệ');
  return Number(v);
}
function ident(v: unknown, name: string): number {
  if (typeof v !== 'number' || !Number.isSafeInteger(v) || v < 1) throw new BadRequestException(`${name} không hợp lệ`);
  return v;
}
function string(v: unknown, name: string, min: number, max: number): string {
  if (typeof v !== 'string' || v.trim().length < min || v.trim().length > max) throw new BadRequestException(`${name}: yêu cầu ${min}–${max} ký tự`);
  return v.trim();
}
function roles(actor: Identity, allowed: Set<string>): void {
  if (!actor.roles.some(r => allowed.has(r))) throw new ForbiddenException('Không đủ quyền thực hiện');
}
export function safeEvidenceName(raw: unknown): string {
  const name = string(raw, 'Tên tệp chứng cứ', 5, 150);
  if (name !== basename(name) || !/^[\p{L}\p{N}][\p{L}\p{N}_.() -]*\.(pdf|png|jpg|jpeg)$/iu.test(name) || name.includes('..')) {
    throw new BadRequestException('Chỉ chấp nhận tên tệp PDF/JPG/PNG trong evidence/review, không nhập đường dẫn');
  }
  return name;
}
async function checkedLocalFile(name: string): Promise<{ sha: Buffer; size: number; mime: string }> {
  let real: string;
  try { real = await fs.realpath(join(REVIEW_ROOT, name)); }
  catch { throw new BadRequestException('Không tìm thấy tệp chứng cứ trong evidence/review'); }
  // Reject traversal AND symbolic links that point outside the evidence folder.
  if (!real.startsWith(REVIEW_ROOT + sep)) throw new ForbiddenException('Tệp chứng cứ nằm ngoài thư mục cho phép');
  const st = await fs.stat(real);
  if (!st.isFile() || st.size < 100 || st.size > MAX_FILE) throw new BadRequestException('Tệp không hợp lệ hoặc lớn hơn 25 MB');
  const buf = await fs.readFile(real);
  const ext = name.toLowerCase().split('.').pop();
  const isPdf = ext === 'pdf' && buf.subarray(0, 5).toString('ascii') === '%PDF-';
  const isPng = ext === 'png' && buf.subarray(0, 8).equals(Buffer.from([137,80,78,71,13,10,26,10]));
  const isJpg = ['jpg','jpeg'].includes(ext ?? '') && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
  if (!isPdf && !isPng && !isJpg) throw new BadRequestException('Định dạng thực tế không khớp đuôi PDF/JPG/PNG');
  return {sha:createHash('sha256').update(buf).digest(),size:buf.length,mime:isPdf?'application/pdf':isPng?'image/png':'image/jpeg'};
}
function checkOriginSource(url: string | null): void {
  if (!url) throw new BadRequestException('Nguồn chưa có URL chính thức');
  try {
    const u = new URL(url);
    if (u.protocol !== 'https:' || u.username || u.password || ![
      'baohiemxahoi.gov.vn','congbao.chinhphu.vn','vanban.chinhphu.vn','vbpl.vn',
      'dichvucong.gov.vn','vpcp.dichvucong.gov.vn','datafiles.chinhphu.vn'
    ].includes(u.hostname.toLowerCase())) throw new Error('not allowlisted');
  } catch { throw new BadRequestException('Nguồn chưa thuộc danh sách website chính thức được phép'); }
}

@Injectable()
export class EvidenceIntakeService {
  constructor(private readonly db: DatabaseService) {}

  private async context(version: number) {
    const d = this.db.dialect;
    const r=await this.db.request().input('v',sql.BigInt,version).query(`
      SELECT ${d.top1Head} v.id,v.item_id AS "itemId",v.editorial_status AS status,v.created_by AS "createdBy",
        v.review_track AS "reviewTrack",v.content_checked_by AS "contentCheckedBy",
        (SELECT ${d.top1Head} m.actor_id FROM ${d.tbl('moderation_event')} m
         WHERE m.version_id=v.id AND m.action='submit' ORDER BY m.occurred_at DESC,m.id DESC ${d.limit1Tail}) AS "submittedBy"
      FROM ${d.tbl('knowledge_version')} v
      JOIN ${d.tbl('knowledge_item')} i ON i.id=v.item_id AND i.deleted_at IS NULL WHERE v.id=@v
      ${d.limit1Tail};
    `);
    if (!r.recordset.length) throw new NotFoundException('Không tìm thấy bài viết');
    return r.recordset[0] as {itemId:number;status:string;createdBy:number;submittedBy:number|null;
      reviewTrack:string|null;contentCheckedBy:number|null};
  }

  async candidates(raw:string) {
    const version=versionId(raw);
    const c=await this.context(version);
    const r=await this.db.request().input('item',sql.BigInt,c.itemId).query(`
      SELECT src.id AS "sourceId",src.title,src.canonical_url AS url,
             k.review_status AS "reviewStatus",k.review_note AS "reviewNote"
      FROM knowledge_source_candidate k JOIN source src ON src.id=k.source_id
      WHERE k.item_id=@item AND src.archived_at IS NULL ORDER BY src.id;
    `);
    return {versionId:version,status:c.status,items:r.recordset,
      notice:'Nguồn tham khảo chưa phải chứng cứ xác minh. Đăng ký bản lưu trước, người khác kiểm tra sau.'};
  }

  async attach(raw:string, actor:Identity, body:Record<string,unknown>) {
    roles(actor,WRITERS);
    const version=versionId(raw), sourceId=ident(body.sourceId,'Nguồn');
    const name=safeEvidenceName(body.fileName);
    const reason=string(body.reason,'Biên bản tiếp nhận',30,900);
    const locator=string(body.locator,'Vị trí trích dẫn',4,400);
    const ctx=await this.context(version);
    if (!['draft','rejected'].includes(ctx.status)) throw new ConflictException('Chỉ được liên kết chứng cứ khi nội dung là draft/rejected');
    if (!actor.roles.some(r=>WRITERS.has(r) ) && actor.id!==ctx.createdBy)
      throw new ForbiddenException('Không có quyền biên tập bài viết này');
    const source=await this.db.request().input('item',sql.BigInt,ctx.itemId).input('source',sql.BigInt,sourceId).query(`
      SELECT ${this.db.dialect.top1Head} src.canonical_url AS url
      FROM ${this.db.dialect.tbl('knowledge_source_candidate')} k JOIN ${this.db.dialect.tbl('source')} src ON src.id=k.source_id
      WHERE k.item_id=@item AND k.source_id=@source AND src.archived_at IS NULL
      ${this.db.dialect.limit1Tail};
    `);
    if (!source.recordset.length) throw new BadRequestException('Nguồn chưa được đề xuất cho bài viết này');
    const officialUrl=String(source.recordset[0].url ?? '');
    checkOriginSource(officialUrl);
    const checked=await checkedLocalFile(name);
    const key='evidence/review/'+name;
    const d = this.db.dialect;
    const snapshotId = await this.db.transaction(async (req) => {
      const vRes = await req().input('v', sql.BigInt, version).query(`
        SELECT editorial_status, item_id FROM ${d.tbl('knowledge_version')} ${d.updlock} WHERE id=@v ${d.forUpdate};
      `);
      const vRow = vRes.recordset[0] as { editorial_status?: string; item_id?: number } | undefined;
      if (!vRow || !['draft', 'rejected'].includes(vRow.editorial_status ?? '') || Number(vRow.item_id) !== ctx.itemId) {
        throw new ConflictException('Phiên bản đã thay đổi; tải lại');
      }
      const candRes = await req().input('item', sql.BigInt, ctx.itemId).input('source', sql.BigInt, sourceId).query(`
        SELECT 1 FROM ${d.tbl('knowledge_source_candidate')} WHERE item_id=@item AND source_id=@source;
      `);
      if (!candRes.recordset.length) throw new ConflictException('Nguồn không còn thuộc bài viết');

      const faRes = await req().input('key', sql.NVarChar(500), key).query(`
        SELECT ${d.top1Head} id, sha256, size_bytes FROM ${d.tbl('file_asset')} ${d.updlock} WHERE storage_key=@key ${d.forUpdate} ${d.limit1Tail};
      `);
      let assetId: number;
      if (faRes.recordset.length) {
        const fa = faRes.recordset[0] as { id: number; sha256: Buffer; size_bytes: number };
        if (!Buffer.from(fa.sha256).equals(checked.sha) || Number(fa.size_bytes) !== checked.size) {
          throw new ConflictException('Tệp trùng tên nhưng nội dung khác; đặt tên mới, giữ chứng cứ cũ');
        }
        assetId = Number(fa.id);
      } else {
        const insFa = await req()
          .input('key', sql.NVarChar(500), key).input('hash', sql.VarBinary(32), checked.sha)
          .input('mime', sql.NVarChar(120), checked.mime).input('bytes', sql.BigInt, checked.size)
          .query(
            d.isPg
              ? `INSERT INTO file_asset(storage_key,sha256,mime_type,size_bytes,uploaded_at) VALUES(@key,@hash,@mime,@bytes,NOW()) RETURNING id;`
              : `INSERT INTO dbo.file_asset(storage_key,sha256,mime_type,size_bytes,uploaded_at) VALUES(@key,@hash,@mime,@bytes,SYSUTCDATETIME()); SELECT CONVERT(BIGINT,SCOPE_IDENTITY()) AS id;`
          );
        assetId = Number(insFa.recordset[0].id);
      }

      const snapRes = await req()
        .input('source', sql.BigInt, sourceId).input('asset', sql.BigInt, assetId).input('hash', sql.VarBinary(32), checked.sha)
        .query(`SELECT ${d.top1Head} id FROM ${d.tbl('source_snapshot')} WHERE source_id=@source AND file_asset_id=@asset AND content_sha256=@hash ORDER BY id ${d.limit1Tail};`);
      let snapId: number;
      if (snapRes.recordset.length) {
        snapId = Number(snapRes.recordset[0].id);
      } else {
        const insSnap = await req()
          .input('source', sql.BigInt, sourceId).input('hash', sql.VarBinary(32), checked.sha).input('asset', sql.BigInt, assetId)
          .query(
            d.isPg
              ? `INSERT INTO source_snapshot(source_id,captured_at,content_sha256,file_asset_id,captured_url,capture_method) VALUES(@source,NOW(),@hash,@asset,NULL,'manual') RETURNING id;`
              : `INSERT INTO dbo.source_snapshot(source_id,captured_at,content_sha256,file_asset_id,captured_url,capture_method) VALUES(@source,SYSUTCDATETIME(),@hash,@asset,NULL,N'manual'); SELECT CONVERT(BIGINT,SCOPE_IDENTITY()) AS id;`
          );
        snapId = Number(insSnap.recordset[0].id);
      }

      const kvsRes = await req().input('v', sql.BigInt, version).input('snapshot', sql.BigInt, snapId).query(`
        SELECT 1 FROM ${d.tbl('knowledge_version_source')} WHERE version_id=@v AND snapshot_id=@snapshot;
      `);
      if (!kvsRes.recordset.length) {
        await req().input('v', sql.BigInt, version).input('snapshot', sql.BigInt, snapId).input('locator', sql.NVarChar(400), locator).query(`
          INSERT INTO ${d.tbl('knowledge_version_source')}(version_id,snapshot_id,evidence_role,locator) VALUES(@v,@snapshot,'supporting',@locator);
        `);
      }
      const hex = checked.sha.toString('hex').toUpperCase();
      await req()
        .input('v', sql.BigInt, version).input('actor', sql.BigInt, actor.id)
        .input('status', sql.NVarChar(24), vRow.editorial_status)
        .input('note', sql.NVarChar(1000), `Chờ kiểm chứng; SHA256=${hex}; ${reason}`)
        .query(`
          INSERT INTO ${d.tbl('moderation_event')}(version_id,actor_id,action,from_status,to_status,reason_note,occurred_at)
          VALUES(@v,@actor,'evidence_attach',@status,@status,@note,${d.now});
        `);
      return snapId;
    });
    return {ok:true,snapshotId,
      sha256:checked.sha.toString('hex').toUpperCase(),sizeBytes:checked.size,
      verification:'PENDING_REVIEW',published:false};
  }

  // Kiểm duyệt viên xác nhận đã mở đường dẫn nguồn và đối chiếu với nội dung (chạy được trên web thật,
  // không cần tệp trong evidence/review). Người tạo, người gửi duyệt và người gắn nguồn không được tự xác minh.
  // Luồng nhanh (rủi ro thấp): Người phê duyệt tự mở nguồn gốc đối chiếu, vì không qua Kiểm duyệt viên.
  async verifyLink(raw:string, actor:Identity, body:Record<string,unknown>) {
    roles(actor,new Set([...REVIEWERS,...PUBLISHERS]));
    const version=versionId(raw), snapshot=ident(Number(body.snapshotId),'Nguồn');
    const decision=typeof body.decision==='string'?body.decision.trim():'';
    if (!['accepted','rejected'].includes(decision)) throw new BadRequestException('Chọn "Khớp bản gốc" hoặc "Không khớp"');
    const note=string(body.reason,'Ghi chú đối chiếu',20,900);
    if (decision==='accepted' && body.checkedOriginal!==true)
      throw new BadRequestException('Phải tích xác nhận đã mở đường dẫn và đối chiếu nội dung với bản gốc');
    const ctx=await this.context(version);
    if (ctx.status!=='review') throw new ConflictException('Chỉ xác minh nguồn khi bài đang chờ kiểm duyệt');
    const fast = ctx.reviewTrack==='nhanh';
    const allowed = fast ? PUBLISHERS : REVIEWERS;
    if (!actor.roles.some(r=>allowed.has(r)))
      throw new ForbiddenException(fast
        ? 'Tài liệu rủi ro thấp: Người phê duyệt đối chiếu nguồn'
        : 'Tài liệu cần xác minh: Kiểm duyệt viên đối chiếu nguồn');
    const isAdmin = isSuperAdmin(actor);
    if (!isAdmin && (ctx.createdBy===actor.id || ctx.submittedBy===actor.id || ctx.contentCheckedBy===actor.id))
      throw new ForbiddenException('Người tạo hoặc gửi duyệt không được tự xác minh nguồn');
    const d=this.db.dialect;
    await this.db.transaction(async (req) => {
      const link=await req().input('v',sql.BigInt,version).input('s',sql.BigInt,snapshot).query(`
        SELECT 1 AS x FROM ${d.tbl('knowledge_version_source')} WHERE version_id=@v AND snapshot_id=@s;
      `);
      if (!link.recordset.length) throw new NotFoundException('Nguồn này không thuộc bài đang duyệt');
      const attached=await req().input('v',sql.BigInt,version).input('actor',sql.BigInt,actor.id).query(`
        SELECT 1 AS x FROM ${d.tbl('moderation_event')}
        WHERE version_id=@v AND actor_id=@actor AND action IN ('evidence_attach','update_link');
      `);
      if (!isAdmin && attached.recordset.length) throw new ForbiddenException('Người đã gắn nguồn không được tự xác minh nguồn đó');
      await req()
        .input('s',sql.BigInt,snapshot).input('actor',sql.BigInt,actor.id)
        .input('decision',sql.NVarChar(20),decision).input('note',sql.NVarChar(1000),note)
        .query(`
          INSERT INTO ${d.tbl('source_verification')}(source_snapshot_id,reviewer_id,decision,evidence_note,verified_at,valid_until)
          VALUES(@s,@actor,@decision,@note,${d.now},${decision==='accepted'?d.intervalPlusDays(365):'NULL'});
        `);
      await req()
        .input('v',sql.BigInt,version).input('actor',sql.BigInt,actor.id)
        .input('note',sql.NVarChar(1000),`${decision==='accepted'?'Nguồn khớp bản gốc':'Nguồn không khớp'}: ${note}`)
        .query(`
          INSERT INTO ${d.tbl('moderation_event')}(version_id,actor_id,action,from_status,to_status,reason_note,occurred_at)
          VALUES(@v,@actor,'evidence_check','review','review',@note,${d.now});
        `);
    });
    return {ok:true,snapshotId:snapshot,decision};
  }

  async verify(raw:string, actor:Identity, body:Record<string,unknown>) {
    roles(actor,REVIEWERS);
    const version=versionId(raw),snapshot=ident(body.snapshotId,'Snapshot');
    const decision=string(body.decision,'Quyết định',7,20);
    if (!['accepted','rejected','needs_review'].includes(decision))
      throw new BadRequestException('Quyết định xác minh không hợp lệ');
    const note=string(body.reason,'Biên bản xác minh độc lập',80,900);
    if (body.checkedOriginal!==true || body.checkedHash!==true || body.checkedContent!==true || body.checkedCompleteness!==true)
      throw new BadRequestException('Phải trực tiếp kiểm tra URL chính thức, bản lưu, SHA-256 và tính đầy đủ');
    const ctx=await this.context(version);
    if(ctx.status!=='review') throw new ConflictException('Bài viết phải ở trạng thái review trước khi xác minh');
    const isAdmin = isSuperAdmin(actor);
    if(!isAdmin && (ctx.createdBy===actor.id || ctx.submittedBy===actor.id))
      throw new ForbiddenException('Người biên tập/gửi duyệt không được tự xác minh');
    const result=await this.db.request().input('v',sql.BigInt,version).input('snapshot',sql.BigInt,snapshot).query(`
      SELECT ${this.db.dialect.top1Head} fa.storage_key AS "storageKey", fa.sha256 AS "originalHash", fa.size_bytes AS "sizeBytes",
        s.canonical_url AS "officialUrl", ss.content_sha256 AS "snapshotHash"
      FROM ${this.db.dialect.tbl('knowledge_version_source')} ks
      JOIN ${this.db.dialect.tbl('source_snapshot')} ss ON ss.id=ks.snapshot_id
      JOIN ${this.db.dialect.tbl('source')} s ON s.id=ss.source_id
      JOIN ${this.db.dialect.tbl('file_asset')} fa ON fa.id=ss.file_asset_id
      WHERE ks.version_id=@v AND ks.snapshot_id=@snapshot
      ${this.db.dialect.limit1Tail};
    `);
    if (!result.recordset.length) throw new NotFoundException('Snapshot chưa liên kết bài viết');
    const f=result.recordset[0] as { storageKey: string; originalHash: Buffer; sizeBytes: number; officialUrl: string | null; snapshotHash: Buffer };
    checkOriginSource(f.officialUrl);
    if (typeof f.storageKey!=='string' || !/^evidence\/review\//.test(f.storageKey))
      throw new BadRequestException('Chỉ xác minh bản lưu đã tiếp nhận qua công cụ mới');
    const safeName=safeEvidenceName(f.storageKey.slice('evidence/review/'.length));
    const checked=await checkedLocalFile(safeName);
    if (!checked.sha.equals(Buffer.from(f.originalHash)) ||
        !checked.sha.equals(Buffer.from(f.snapshotHash)) || checked.size!==Number(f.sizeBytes))
      throw new ConflictException('SHA-256 bản lưu đã thay đổi; không được xác minh');
    const validUntil=string(body.validUntil,'Hạn xác minh',10,10);
    if (!/^\d{4}-\d\d-\d\d$/.test(validUntil) || !Number.isFinite(Date.parse(validUntil+'T00:00:00Z')) || new Date(validUntil+'T00:00:00Z').toISOString().slice(0,10)!==validUntil)
      throw new BadRequestException('Hạn xác minh phải là YYYY-MM-DD');
    const day=Date.parse(validUntil+'T00:00:00Z');
    const max=Date.now()+366*86400000;
    if(!Number.isFinite(day)||day<=Date.now()+86400000||day>max)
      throw new BadRequestException('Hạn đối chiếu phải từ ngày mai đến tối đa 366 ngày');
    const d = this.db.dialect;
    await this.db.transaction(async (req) => {
      const vRes = await req().input('v', sql.BigInt, version).query(`
        SELECT created_by, editorial_status FROM ${d.tbl('knowledge_version')} ${d.updlock} WHERE id=@v ${d.forUpdate};
      `);
      const vRow = vRes.recordset[0] as { created_by?: number; editorial_status?: string } | undefined;
      const subRes = await req().input('v', sql.BigInt, version).query(`
        SELECT ${d.top1Head} actor_id FROM ${d.tbl('moderation_event')} WHERE version_id=@v AND action='submit' ORDER BY occurred_at DESC, id DESC ${d.limit1Tail};
      `);
      const submitter = subRes.recordset[0]?.actor_id as number | undefined;
      if (!vRow || vRow.editorial_status !== 'review' || (!isAdmin && (Number(vRow.created_by) === actor.id || Number(submitter) === actor.id))) {
        throw new ForbiddenException('Không đủ điều kiện xác minh độc lập');
      }
      const attRes = await req().input('v', sql.BigInt, version).input('actor', sql.BigInt, actor.id).query(`
        SELECT 1 FROM ${d.tbl('moderation_event')} WHERE version_id=@v AND action='evidence_attach' AND actor_id=@actor;
      `);
      if (!isAdmin && attRes.recordset.length) throw new ForbiddenException('Người đã tiếp nhận chứng cứ không được tự xác minh');

      const roleRes = await req().input('actor', sql.BigInt, actor.id).query(`
        SELECT 1 FROM ${d.tbl('user_role')} ur JOIN ${d.tbl('role')} r ON r.id=ur.role_id JOIN ${d.tbl('app_user')} u ON u.id=ur.user_id
        WHERE ur.user_id=@actor AND r.role_code IN ('reviewer','admin') AND u.account_status='active';
      `);
      if (!roleRes.recordset.length) throw new ForbiddenException('Thiếu quyền kiểm duyệt');

      const matchRes = await req().input('v', sql.BigInt, version).input('snapshot', sql.BigInt, snapshot).input('hash', sql.VarBinary(32), checked.sha).query(`
        SELECT 1 FROM ${d.tbl('knowledge_version_source')} kvs JOIN ${d.tbl('source_snapshot')} ss ON ss.id=kvs.snapshot_id
        WHERE kvs.version_id=@v AND kvs.snapshot_id=@snapshot AND ss.content_sha256=@hash;
      `);
      if (!matchRes.recordset.length) throw new ConflictException('Bản lưu không còn khớp');

      const dupRes = await req().input('snapshot', sql.BigInt, snapshot).input('actor', sql.BigInt, actor.id).input('decision', sql.NVarChar(20), decision).query(`
        SELECT 1 FROM ${d.tbl('source_verification')} ${d.updlock} WHERE source_snapshot_id=@snapshot AND reviewer_id=@actor AND decision=@decision
          AND verified_at > ${d.intervalMinusMinutes(1)} ${d.forUpdate};
      `);
      if (dupRes.recordset.length) throw new ConflictException('Người kiểm duyệt đã ghi quyết định cùng loại cho snapshot này');

      await req()
        .input('snapshot', sql.BigInt, snapshot).input('actor', sql.BigInt, actor.id)
        .input('decision', sql.NVarChar(20), decision).input('note', sql.NVarChar(1000), note)
        .input('until', sql.Date, validUntil)
        .query(`
          INSERT INTO ${d.tbl('source_verification')}(source_snapshot_id,reviewer_id,decision,evidence_note,verified_at,valid_until)
          VALUES(@snapshot,@actor,@decision,@note,${d.now},${d.castTimestamptz('@until')});
        `);
      await req()
        .input('v', sql.BigInt, version).input('actor', sql.BigInt, actor.id)
        .input('note', sql.NVarChar(1000), `${decision}: ${note}`)
        .query(`
          INSERT INTO ${d.tbl('moderation_event')}(version_id,actor_id,action,from_status,to_status,reason_note,occurred_at)
          VALUES(@v,@actor,'evidence_check','review','review',@note,${d.now});
        `);
    });
    return {ok:true,snapshotId:snapshot,decision,notice:'Kết quả xác minh được ghi lịch sử; không tự phê duyệt hoặc công bố'};
  }
}

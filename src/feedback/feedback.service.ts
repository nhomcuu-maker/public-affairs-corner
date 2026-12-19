import { BadRequestException, ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { createHash, createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import * as sql from '../database/db-types';
import { DatabaseService } from '../database/database.service';
import { ALLOWED_ANSWER_STATUSES, safeMetrics, validateFeedback } from './feedback.logic';
import type { Identity } from '../auth/auth.service';

const VALID_MS=45*60*1000;
const PUBLIC_KINDS = new Set(['content_error', 'suggestion', 'question', 'scam_tip', 'other']);
const PUBLIC_STATUSES = new Set(['received', 'in_review', 'resolved', 'rejected']);

function makeTrackingCode(): string {
  const hex = randomBytes(6).toString('hex').toUpperCase();
  return `PH-${hex.slice(0, 4)}-${hex.slice(4, 8)}-${hex.slice(8, 12)}`;
}

@Injectable()
export class FeedbackService {
  // Ephemeral signing key: receipts expire after restart; no env secret or stored raw questions.
  private readonly secret=randomBytes(32);
  private publicTableEnsured = false;
  constructor(private readonly db:DatabaseService) {}

  private async ensurePublicTable(): Promise<void> {
    if (this.publicTableEnsured) return;
    if (this.db.engine === 'postgres') {
      await this.db.request().query(`
        CREATE TABLE IF NOT EXISTS public_feedback (
          id BIGSERIAL PRIMARY KEY,
          tracking_code VARCHAR(32) NOT NULL UNIQUE,
          kind VARCHAR(32) NOT NULL,
          subject VARCHAR(200) NOT NULL,
          message TEXT NOT NULL,
          email VARCHAR(200) NULL,
          related_code VARCHAR(100) NULL,
          status VARCHAR(32) NOT NULL DEFAULT 'received',
          admin_reply TEXT NULL,
          reviewed_by BIGINT NULL,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );
      `);
    }
    this.publicTableEnsured = true;
  }

  async submitPublicFeedback(payload: unknown) {
    if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
      throw new BadRequestException('Dữ liệu góp ý không hợp lệ.');
    }
    const raw = payload as Record<string, unknown>;
    const kind = String(raw.kind ?? '').trim();
    const subject = String(raw.subject ?? '').trim();
    const message = String(raw.message ?? '').trim();
    const email = raw.email ? String(raw.email).trim() : null;
    const relatedCode = raw.relatedCode ? String(raw.relatedCode).trim().slice(0, 100) : null;

    if (!PUBLIC_KINDS.has(kind)) throw new BadRequestException('Loại góp ý không hợp lệ.');
    if (subject.length < 3 || subject.length > 200) throw new BadRequestException('Tiêu đề cần từ 3 đến 200 ký tự.');
    if (message.length < 10 || message.length > 2000) throw new BadRequestException('Nội dung cần từ 10 đến 2000 ký tự.');
    if (email && (email.length > 200 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))) {
      throw new BadRequestException('Email liên hệ không đúng định dạng.');
    }

    await this.ensurePublicTable();
    const trackingCode = makeTrackingCode();
    const d = this.db.dialect;
    await this.db.request()
      .input('code', sql.NVarChar(32), trackingCode)
      .input('kind', sql.NVarChar(32), kind)
      .input('subject', sql.NVarChar(200), subject)
      .input('message', sql.NVarChar(2000), message)
      .input('email', sql.NVarChar(200), email)
      .input('related', sql.NVarChar(100), relatedCode)
      .query(`INSERT INTO ${d.tbl('public_feedback')} (tracking_code,kind,subject,message,email,related_code,status,created_at,updated_at)
        VALUES(@code,@kind,@subject,@message,@email,@related,'received',${d.now},${d.now});`);
    return { ok: true, trackingCode };
  }

  async trackPublicFeedback(payload: unknown) {
    const raw = (payload && typeof payload === 'object') ? payload as Record<string, unknown> : {};
    const code = String(raw.code ?? '').trim().toUpperCase();
    if (!/^PH-[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4}$/.test(code)) {
      throw new BadRequestException('Mã theo dõi không hợp lệ (định dạng PH-XXXX-XXXX-XXXX).');
    }
    await this.ensurePublicTable();
    const d = this.db.dialect;
    const res = await this.db.request()
      .input('code', sql.NVarChar(32), code)
      .query(`SELECT status,kind,subject,admin_reply AS reply,created_at AS "createdAt",updated_at AS "updatedAt"
        FROM ${d.tbl('public_feedback')} WHERE tracking_code=@code;`);
    const row = res.recordset?.[0];
    if (!row) return { found: false };
    return { found: true, ...row };
  }

  async listPublicFeedback(statusFilter?: string, kindFilter?: string) {
    await this.ensurePublicTable();
    const d = this.db.dialect;
    const req = this.db.request();
    const where: string[] = [];
    if (statusFilter && PUBLIC_STATUSES.has(statusFilter)) {
      req.input('status', sql.NVarChar(32), statusFilter);
      where.push('status=@status');
    }
    if (kindFilter && PUBLIC_KINDS.has(kindFilter)) {
      req.input('kind', sql.NVarChar(32), kindFilter);
      where.push('kind=@kind');
    }
    const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';
    const itemsRes = await req.query(`SELECT ${d.topHead(100)} id,tracking_code AS "trackingCode",kind,subject,message,email,related_code AS "relatedCode",
      status,admin_reply AS reply,created_at AS "createdAt",updated_at AS "updatedAt"
      FROM ${d.tbl('public_feedback')} ${whereSql} ORDER BY id DESC ${d.limitTail(100)};`);
    const countsRes = await this.db.request().query(`SELECT status,COUNT(*) AS total FROM ${d.tbl('public_feedback')} GROUP BY status;`);
    return { items: itemsRes.recordset, counts: countsRes.recordset };
  }

  async replyPublicFeedback(id: string, payload: unknown, actor: Identity) {
    if (!/^[1-9]\d{0,14}$/.test(id)) throw new BadRequestException('Mã góp ý không hợp lệ.');
    if (!actor.roles.some(x => x === 'admin' || x === 'reviewer')) {
      throw new ForbiddenException('Chỉ Admin hoặc Reviewer mới được phản hồi góp ý.');
    }
    const raw = (payload && typeof payload === 'object') ? payload as Record<string, unknown> : {};
    const status = String(raw.status ?? 'resolved').trim();
    const reply = raw.reply === undefined || raw.reply === null ? '' : String(raw.reply).trim();
    if (!PUBLIC_STATUSES.has(status)) throw new BadRequestException('Trạng thái xử lý không hợp lệ.');
    if (reply.length > 2000) throw new BadRequestException('Nội dung phản hồi tối đa 2000 ký tự.');

    await this.ensurePublicTable();
    const d = this.db.dialect;
    const response = await this.db.request()
      .input('id', sql.BigInt, id)
      .input('status', sql.NVarChar(32), status)
      .input('reply', sql.NVarChar(2000), reply || null)
      .input('reviewer', sql.BigInt, actor.id)
      .query(`UPDATE ${d.tbl('public_feedback')} SET status=@status,admin_reply=@reply,reviewed_by=@reviewer,updated_at=${d.now} WHERE id=@id;`);
    if (Number(response.rowsAffected[0]) !== 1) throw new NotFoundException('Không tìm thấy góp ý này.');
    return { ok: true, message: 'Đã cập nhật trạng thái và phản hồi góp ý.' };
  }
  issue(answer:Record<string,unknown>):string {
    const data={...safeMetrics(answer),issued:Date.now(),nonce:randomBytes(18).toString('base64url')};
    const encoded=Buffer.from(JSON.stringify(data),'utf8').toString('base64url');
    const signature=createHmac('sha256',this.secret).update(encoded).digest('base64url');
    return `${encoded}.${signature}`;
  }
  private verify(receipt:string):{scope:string;intent:string;status:string;count:number} {
    const parts=receipt.split('.');
    if(parts.length!==2||parts[1].length!==43)throw new BadRequestException('Mã phản hồi không hợp lệ.');
    const expected=createHmac('sha256',this.secret).update(parts[0]).digest();
    const signature=Buffer.from(parts[1],'base64url');
    if(expected.length!==signature.length||!timingSafeEqual(expected,signature))throw new BadRequestException('Mã phản hồi không hợp lệ.');
    let data:any;
    try{data=JSON.parse(Buffer.from(parts[0],'base64url').toString('utf8'));}catch{throw new BadRequestException('Mã phản hồi không hợp lệ.');}
    if(!data||!Number.isSafeInteger(data.issued)||data.issued>Date.now()+60000||Date.now()-data.issued>VALID_MS)
      throw new BadRequestException('Mã phản hồi hết hạn. Hãy hỏi lại để đánh giá.');
    if(!['public','staff'].includes(data.scope)||!['SAFETY','BENEFIT','PROCEDURE','GENERAL'].includes(data.intent)||
       !(ALLOWED_ANSWER_STATUSES as readonly string[]).includes(data.status)||
       !Number.isInteger(data.count)||data.count<0||data.count>9||typeof data.nonce!=='string'||data.nonce.length<20)
      throw new BadRequestException('Mã phản hồi không hợp lệ.');
    return {scope:data.scope,intent:data.intent,status:data.status,count:data.count};
  }
  async submit(payload:unknown) {
    let form;
    try{form=validateFeedback(payload);}catch(e){throw new BadRequestException((e as Error).message);}
    const metadata=this.verify(form.receipt);
    const digest=createHash('sha256').update(form.receipt).digest();
    try{
      const d = this.db.dialect;
      await this.db.request().input('digest',sql.VarBinary(32),digest)
        .input('vote',sql.NVarChar(16),form.vote)
        .input('reason',sql.NVarChar(30),form.reason)
        .input('scope',sql.NVarChar(12),metadata.scope)
        .input('intent',sql.NVarChar(16),metadata.intent)
        .input('status',sql.NVarChar(32),metadata.status)
        .input('count',sql.SmallInt,metadata.count)
        .query(`INSERT INTO ${d.tbl('assistant_feedback')} (receipt_sha256,vote,reason_kind,answer_scope,answer_status,intent,source_count,created_at,review_status)
          VALUES(@digest,@vote,@reason,@scope,@status,@intent,@count,${d.now},'pending');`);
    }catch(err){
      if(/2601|2627|23505|duplicate|unique/i.test(String((err as Error).message)))throw new ConflictException('Phản hồi này đã được gửi.');
      throw err;
    }
    return {ok:true,message:'Đã tiếp nhận đánh giá. Cảm ơn bạn đã giúp cải thiện hệ thống.'};
  }
  async overview(){
    const d = this.db.dialect;
    const stats=await this.db.request().query(`SELECT vote,reason_kind AS reason,COUNT(*) AS total FROM ${d.tbl('assistant_feedback')} GROUP BY vote,reason_kind ORDER BY total DESC;`);
    const items=await this.db.request().query(`SELECT ${d.topHead(60)} id,vote,reason_kind AS reason,answer_scope AS scope,answer_status AS "answerStatus",
       intent,source_count AS "sourceCount",created_at AS "createdAt",review_status AS "reviewStatus",reviewed_at AS "reviewedAt"
       FROM ${d.tbl('assistant_feedback')} ORDER BY id DESC ${d.limitTail(60)};`);
    return {stats:stats.recordset,items:items.recordset,privacy:'Không lưu nội dung câu hỏi, câu trả lời, IP, email hoặc mã OTP.'};
  }
  async markReviewed(id:string,actor:Identity){
    if(!/^[1-9]\d{0,14}$/.test(id))throw new BadRequestException('Mã phản hồi không hợp lệ.');
    if(!actor.roles.some(x=>x==='admin'||x==='reviewer'))throw new ForbiddenException('Chỉ Admin/Reviewer được đánh dấu đã xem xét.');
    const d = this.db.dialect;
    const response=await this.db.request().input('id',sql.BigInt,id).input('reviewer',sql.BigInt,actor.id)
      .query(`UPDATE ${d.tbl('assistant_feedback')} SET review_status='reviewed',reviewed_by=@reviewer,reviewed_at=${d.now}
        WHERE id=@id AND review_status='pending';`);
    if(Number(response.rowsAffected[0])!==1)throw new NotFoundException('Không tìm thấy phản hồi đang chờ xử lý.');
    return {ok:true,message:'Đã đánh dấu phản hồi được xem xét.'};
  }
}

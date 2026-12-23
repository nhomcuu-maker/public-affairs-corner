import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import * as crypto from 'node:crypto';
import * as sql from '../database/db-types';
import { DatabaseService } from '../database/database.service';
import type { Identity } from '../auth/auth.service';

const ALLOWED_EXT_MIME: Record<string, string> = {
  pdf: 'application/pdf',
  doc: 'application/msword',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  xls: 'application/vnd.ms-excel',
  xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
};

const UPLOAD_ROLES = new Set(['admin', 'editor', 'author']);
const STAFF_ROLES = new Set(['admin', 'editor', 'author', 'reviewer', 'publisher']);

function maxFormBytes(): number {
  const mb = Number(process.env.FORM_TEMPLATE_MAX_MB ?? 10);
  const safeMb = Number.isFinite(mb) && mb >= 1 && mb <= 25 ? mb : 10;
  return Math.floor(safeMb * 1024 * 1024);
}

function verifyDocMagic(buf: Buffer, ext: string): boolean {
  if (buf.length < 4) return false;
  if (ext === 'pdf') return buf.subarray(0, 4).toString('ascii') === '%PDF';
  // DOC / XLS: OLE2 Compound File Binary Format (D0 CF 11 E0)
  if (ext === 'doc' || ext === 'xls') {
    return buf[0] === 0xd0 && buf[1] === 0xcf && buf[2] === 0x11 && buf[3] === 0xe0;
  }
  // DOCX / XLSX: ZIP archive (PK 03 04)
  if (ext === 'docx' || ext === 'xlsx') {
    return buf[0] === 0x50 && buf[1] === 0x4b && (buf[2] === 0x03 || buf[2] === 0x05 || buf[2] === 0x07);
  }
  return false;
}

function sanitizeFileName(raw: string): string {
  const base = raw.replace(/[/\\]/g, '').replace(/[\r\n\t\0]/g, ' ').trim();
  return (base || 'mau-don').slice(0, 200);
}

@Injectable()
export class FormTemplateService {
  constructor(private readonly db: DatabaseService) {}

  private supabaseConfig(): { url: string; key: string; bucket: string } | null {
    const url = (process.env.SUPABASE_URL ?? '').trim().replace(/\/+$/, '');
    const key = (process.env.SUPABASE_SERVICE_ROLE_KEY ?? '').trim();
    const bucket = (process.env.SUPABASE_FORMS_BUCKET ?? 'form-templates').trim() || 'form-templates';
    if (!url || !key) return null;
    return { url, key, bucket };
  }

  private async uploadToSupabaseStorage(
    cfg: { url: string; key: string; bucket: string },
    objectPath: string,
    buf: Buffer,
    mime: string,
  ): Promise<boolean> {
    try {
      const target = `${cfg.url}/storage/v1/object/${encodeURIComponent(cfg.bucket)}/${objectPath.split('/').map(encodeURIComponent).join('/')}`;
      const res = await fetch(target, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${cfg.key}`,
          apikey: cfg.key,
          'Content-Type': mime,
          'x-upsert': 'true',
        },
        body: new Uint8Array(buf),
      });
      return res.ok;
    } catch {
      return false;
    }
  }

  private async downloadFromSupabaseStorage(
    cfg: { url: string; key: string; bucket: string },
    objectPath: string,
  ): Promise<Buffer | null> {
    try {
      const target = `${cfg.url}/storage/v1/object/${encodeURIComponent(cfg.bucket)}/${objectPath.split('/').map(encodeURIComponent).join('/')}`;
      const res = await fetch(target, {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${cfg.key}`,
          apikey: cfg.key,
        },
      });
      if (!res.ok) return null;
      return Buffer.from(await res.arrayBuffer());
    } catch {
      return null;
    }
  }

  async upload(rawVersionId: string, actor: Identity, body: Record<string, unknown>) {
    if (!actor.roles.some((r) => UPLOAD_ROLES.has(r))) {
      throw new ForbiddenException('Tài khoản không có quyền tải lên tệp mẫu đơn.');
    }
    if (!/^[1-9]\d{0,14}$/.test(rawVersionId)) {
      throw new BadRequestException('ID phiên bản không hợp lệ.');
    }
    const versionId = Number(rawVersionId);

    const fileName = sanitizeFileName(String(body.fileName ?? ''));
    const ext = fileName.includes('.') ? fileName.split('.').pop()!.toLowerCase() : '';
    const mime = ALLOWED_EXT_MIME[ext];
    if (!mime) {
      throw new BadRequestException('Chỉ hỗ trợ các định dạng tệp: PDF, DOC, DOCX, XLS, XLSX.');
    }

    const base64Raw = String(body.dataBase64 ?? '').trim();
    const cleaned = base64Raw.replace(/^data:[^;]+;base64,/, '');
    if (!cleaned) throw new BadRequestException('Thiếu dữ liệu tệp tải lên.');
    const buf = Buffer.from(cleaned, 'base64');
    const limit = maxFormBytes();
    if (buf.length === 0) throw new BadRequestException('Tệp rỗng.');
    if (buf.length > limit) {
      throw new BadRequestException(`Dung lượng tệp vượt quá giới hạn ${Math.round(limit / (1024 * 1024))} MB.`);
    }
    if (!verifyDocMagic(buf, ext)) {
      throw new BadRequestException(`Nội dung tệp không khớp định dạng .${ext.toUpperCase()} hợp lệ.`);
    }

    const d = this.db.dialect;
    const vCheck = await this.db.request().input('id', sql.BigInt, versionId).query(`
      SELECT ${d.top1Head} id, editorial_status AS status, withdrawn_at AS "withdrawnAt"
      FROM ${d.tbl('knowledge_version')} WHERE id=@id ${d.limit1Tail};
    `);
    const vRow = vCheck.recordset[0] as { id?: number; status?: string; withdrawnAt?: unknown } | undefined;
    if (!vRow) throw new NotFoundException('Không tìm thấy phiên bản thủ tục.');

    const shaBuf = crypto.createHash('sha256').update(buf).digest();
    const shaHex = shaBuf.toString('hex');
    const objectPath = `v${versionId}/${shaHex.slice(0, 20)}_${Date.now().toString(36)}.${ext}`;

    let storageBackend: 'supabase' | 'db' = 'db';
    let storagePath: string | null = null;
    let fileBytes: Buffer | null = buf;

    const sb = this.supabaseConfig();
    if (sb) {
      const ok = await this.uploadToSupabaseStorage(sb, objectPath, buf, mime);
      if (ok) {
        storageBackend = 'supabase';
        storagePath = objectPath;
        fileBytes = null;
      }
    }

    const ins = await this.db.request()
      .input('vid', sql.BigInt, versionId)
      .input('name', sql.NVarChar(300), fileName)
      .input('ext', sql.NVarChar(10), ext)
      .input('mime', sql.NVarChar(120), mime)
      .input('size', sql.Int, buf.length)
      .input('sha', sql.VarBinary(32), shaBuf)
      .input('backend', sql.NVarChar(20), storageBackend)
      .input('spath', sql.NVarChar(500), storagePath)
      .input('bytes', sql.VarBinary(sql.MAX), fileBytes)
      .input('actor', sql.BigInt, actor.id)
      .query(
        d.isPg
          ? `INSERT INTO form_template_file(version_id, original_name, ext, mime_type, size_bytes, sha256, storage_backend, storage_path, file_bytes, uploaded_by, uploaded_at)
             VALUES (@vid, @name, @ext, @mime, @size, @sha, @backend, @spath, @bytes, @actor, NOW())
             RETURNING id, uploaded_at AS "uploadedAt";`
          : `INSERT INTO dbo.form_template_file(version_id, original_name, ext, mime_type, size_bytes, sha256, storage_backend, storage_path, file_bytes, uploaded_by, uploaded_at)
             OUTPUT INSERTED.id, INSERTED.uploaded_at AS "uploadedAt"
             VALUES (@vid, @name, @ext, @mime, @size, @sha, @backend, @spath, @bytes, @actor, SYSUTCDATETIME());`,
      );

    const fileId = Number(ins.recordset[0]?.id ?? 0);
    return {
      ok: true,
      file: {
        id: fileId,
        name: fileName,
        ext,
        mimeType: mime,
        sizeBytes: buf.length,
        storageBackend,
        url: `/api/form-templates/${fileId}`,
        uploadedAt: ins.recordset[0]?.uploadedAt ?? new Date().toISOString(),
      },
    };
  }

  async serve(rawFileId: string, actor: Identity | null): Promise<{
    buffer: Buffer;
    mimeType: string;
    fileName: string;
  }> {
    if (!/^[1-9]\d{0,14}$/.test(rawFileId)) {
      throw new BadRequestException('ID tệp không hợp lệ.');
    }
    const fileId = Number(rawFileId);
    const d = this.db.dialect;
    const res = await this.db.request().input('id', sql.BigInt, fileId).query(`
      SELECT ${d.top1Head} f.id, f.version_id AS "versionId", f.original_name AS "originalName",
             f.mime_type AS "mimeType", f.storage_backend AS "storageBackend",
             f.storage_path AS "storagePath", f.file_bytes AS "fileBytes",
             kv.editorial_status AS status, kv.withdrawn_at AS "withdrawnAt"
      FROM ${d.tbl('form_template_file')} f
      JOIN ${d.tbl('knowledge_version')} kv ON kv.id = f.version_id
      WHERE f.id = @id ${d.limit1Tail};
    `);
    const row = res.recordset[0] as {
      id: number; originalName: string; mimeType: string; storageBackend: string;
      storagePath: string | null; fileBytes: Buffer | Uint8Array | null;
      status: string; withdrawnAt: unknown;
    } | undefined;
    if (!row) throw new NotFoundException('Không tìm thấy tệp mẫu đơn.');

    const isPublic = row.status === 'published' && !row.withdrawnAt;
    if (!isPublic) {
      const isStaff = Boolean(actor && actor.roles.some((r) => STAFF_ROLES.has(r)));
      if (!isStaff) {
        throw new ForbiddenException('Người dân chỉ được tải tệp thuộc phiên bản thủ tục đã công bố.');
      }
    }

    let buffer: Buffer | null = null;
    if (row.storageBackend === 'supabase' && row.storagePath) {
      const sb = this.supabaseConfig();
      if (sb) buffer = await this.downloadFromSupabaseStorage(sb, row.storagePath);
    }
    if (!buffer && row.fileBytes) {
      buffer = Buffer.isBuffer(row.fileBytes) ? row.fileBytes : Buffer.from(row.fileBytes);
    }
    if (!buffer || buffer.length === 0) {
      throw new NotFoundException('Không thể đọc nội dung tệp mẫu đơn.');
    }

    return {
      buffer,
      mimeType: row.mimeType,
      fileName: sanitizeFileName(row.originalName),
    };
  }
}

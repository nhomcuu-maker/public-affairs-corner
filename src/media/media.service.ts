import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import * as crypto from 'node:crypto';
import * as fs from 'node:fs';
import * as path from 'node:path';
import * as sql from '../database/db-types';
import { DatabaseService } from '../database/database.service';
import type { Identity } from '../auth/auth.service';

const MEDIA_DIR = path.join(process.cwd(), 'data', 'media');
const MANIFEST_PATH = path.join(process.cwd(), 'public', 'assets', 'media', 'manifest.json');
const MAX_IMAGE_BYTES = 3 * 1024 * 1024; // 3 MB

const ALLOWED_MIME_EXT: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'image/avif': '.avif',
};

const WRITERS = new Set(['author', 'editor', 'admin']);

function verifyMagicBytes(buf: Buffer, mime: string): boolean {
  if (buf.length < 12) return false;
  if (mime === 'image/jpeg') {
    return buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
  }
  if (mime === 'image/png') {
    return (
      buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47 &&
      buf[4] === 0x0d && buf[5] === 0x0a && buf[6] === 0x1a && buf[7] === 0x0a
    );
  }
  if (mime === 'image/webp') {
    return buf.subarray(0, 4).toString('ascii') === 'RIFF' &&
      buf.subarray(8, 12).toString('ascii') === 'WEBP';
  }
  if (mime === 'image/avif') {
    const box = buf.subarray(4, 12).toString('ascii');
    return box.startsWith('ftyp') && (box.includes('avif') || box.includes('avis'));
  }
  return false;
}

function isSafeMediaUrl(url: string): boolean {
  const raw = url.trim();
  if (!raw) return false;
  if (/^\.\/assets\/media\/[A-Za-z0-9._-]+\.(jpg|jpeg|png|webp|avif|svg)$/i.test(raw)) return true;
  if (/^\/assets\/media\/[A-Za-z0-9._-]+\.(jpg|jpeg|png|webp|avif|svg)$/i.test(raw)) return true;
  if (/^\/api\/media\/file\/[1-9]\d{0,14}$/.test(raw)) return true;
  try {
    const u = new URL(raw);
    return u.protocol === 'https:' && !u.username && !u.password && !u.port;
  } catch {
    return false;
  }
}

function ensureId(raw: string, label = 'ID'): number {
  if (!/^[1-9]\d{0,14}$/.test(raw) || !Number.isSafeInteger(Number(raw))) {
    throw new BadRequestException(`${label} không hợp lệ`);
  }
  return Number(raw);
}

@Injectable()
export class MediaService {
  constructor(private readonly db: DatabaseService) {}

  async listLibrary() {
    let curated: unknown[] = [];
    try {
      if (fs.existsSync(MANIFEST_PATH)) {
        const parsed = JSON.parse(fs.readFileSync(MANIFEST_PATH, 'utf8'));
        curated = Array.isArray(parsed?.assets) ? parsed.assets : [];
      }
    } catch {
      curated = [];
    }

    let uploaded: Array<Record<string, unknown>> = [];
    try {
      const d = this.db.dialect;
      const res = await this.db.request().query(`
        SELECT ${d.topHead(60)} id, storage_key AS "storageKey", mime_type AS "mimeType",
               size_bytes AS "sizeBytes", asset_kind AS "assetKind",
               alt_text AS "altText", caption, source_credit AS "sourceCredit",
               license_info AS "licenseInfo", category_tag AS "categoryTag",
               uploaded_at AS "uploadedAt"
        FROM ${d.tbl('file_asset')}
        WHERE asset_kind IN ('media_thumbnail', 'media_inline')
        ORDER BY uploaded_at DESC, id DESC ${d.limitTail(60)};
      `);
      uploaded = (res.recordset as Array<Record<string, unknown>>).map((row) => ({
        id: Number(row.id),
        src: `/api/media/file/${row.id}`,
        kind: 'uploaded',
        assetKind: String(row.assetKind ?? 'media_thumbnail'),
        mimeType: String(row.mimeType ?? ''),
        sizeBytes: Number(row.sizeBytes ?? 0),
        alt: String(row.altText ?? ''),
        caption: String(row.caption ?? ''),
        credit: String(row.sourceCredit ?? ''),
        license: String(row.licenseInfo ?? ''),
        category: String(row.categoryTag ?? 'Ảnh tải lên'),
        uploadedAt: row.uploadedAt,
      }));
    } catch {
      // Schema without M15 columns yet: still return curated static library.
      uploaded = [];
    }

    return { curated, uploaded };
  }

  async serveUploadedFile(rawId: string): Promise<{ buffer: Buffer; mimeType: string }> {
    const id = ensureId(rawId, 'Mã ảnh');
    const d = this.db.dialect;
    const res = await this.db.request().input('id', sql.BigInt, id).query(`
      SELECT ${d.top1Head} storage_key AS "storageKey", mime_type AS "mimeType", asset_kind AS "assetKind"
      FROM ${d.tbl('file_asset')}
      WHERE id = @id AND asset_kind IN ('media_thumbnail', 'media_inline')
      ${d.limit1Tail};
    `);
    if (!res.recordset.length) {
      throw new NotFoundException('Không tìm thấy ảnh minh họa');
    }
    const row = res.recordset[0] as { storageKey: string; mimeType: string };
    const safeName = path.basename(String(row.storageKey ?? ''));
    const fullPath = path.resolve(MEDIA_DIR, safeName);
    if (!fullPath.startsWith(path.resolve(MEDIA_DIR) + path.sep) || !fs.existsSync(fullPath)) {
      throw new NotFoundException('Tệp ảnh không tồn tại trên máy chủ');
    }
    return {
      buffer: fs.readFileSync(fullPath),
      mimeType: ALLOWED_MIME_EXT[row.mimeType] ? row.mimeType : 'application/octet-stream',
    };
  }

  async uploadImage(actor: Identity, body: Record<string, unknown>) {
    if (!actor.roles.some((r) => WRITERS.has(r))) {
      throw new ForbiddenException('Chỉ Biên tập viên hoặc Quản trị viên mới được tải ảnh minh họa lên');
    }
    const mimeType = String(body.mimeType ?? '').trim().toLowerCase();
    const ext = ALLOWED_MIME_EXT[mimeType];
    if (!ext) {
      throw new BadRequestException('Chỉ chấp nhận định dạng ảnh JPEG, PNG, WebP hoặc AVIF (không nhận SVG/PDF)');
    }
    const base64Raw = String(body.dataBase64 ?? '').trim().replace(/^data:image\/[a-z0-9+.-]+;base64,/i, '');
    if (!base64Raw) {
      throw new BadRequestException('Thiếu dữ liệu ảnh tải lên');
    }
    const buf = Buffer.from(base64Raw, 'base64');
    if (buf.length === 0 || buf.length > MAX_IMAGE_BYTES) {
      throw new BadRequestException('Dung lượng ảnh phải lớn hơn 0 và không vượt quá 3 MB');
    }
    if (!verifyMagicBytes(buf, mimeType)) {
      throw new BadRequestException('Nội dung tệp không khớp định dạng ảnh đã khai báo');
    }

    const assetKind = body.assetKind === 'media_inline' ? 'media_inline' : 'media_thumbnail';
    const altText = String(body.altText ?? '').trim().slice(0, 300);
    if (altText.length < 3) {
      throw new BadRequestException('Vui lòng nhập văn bản thay thế (alt text) tối thiểu 3 ký tự');
    }
    const caption = String(body.caption ?? '').trim().slice(0, 500) || null;
    const sourceCredit = String(body.sourceCredit ?? '').trim().slice(0, 300) || null;
    const licenseInfo = String(body.licenseInfo ?? '').trim().slice(0, 300) || null;
    const categoryTag = String(body.categoryTag ?? '').trim().slice(0, 80) || null;

    const sha256 = crypto.createHash('sha256').update(buf).digest();
    const shaHex = sha256.toString('hex');
    const storageKey = `media_${shaHex.slice(0, 24)}${ext}`;

    fs.mkdirSync(MEDIA_DIR, { recursive: true });
    const fullPath = path.join(MEDIA_DIR, storageKey);
    if (!fs.existsSync(fullPath)) {
      fs.writeFileSync(fullPath, buf);
    }

    const d = this.db.dialect;
    const existing = await this.db.request().input('key', sql.NVarChar(500), storageKey).query(`
      SELECT ${d.top1Head} id FROM ${d.tbl('file_asset')}
      WHERE storage_key = @key AND asset_kind IN ('media_thumbnail', 'media_inline')
      ${d.limit1Tail};
    `);
    let assetId: number;
    if (existing.recordset.length) {
      assetId = Number(existing.recordset[0].id);
    } else {
      const ins = await this.db.request()
        .input('key', sql.NVarChar(500), storageKey)
        .input('hash', sql.VarBinary(32), sha256)
        .input('mime', sql.NVarChar(120), mimeType)
        .input('bytes', sql.BigInt, buf.length)
        .input('kind', sql.NVarChar(24), assetKind)
        .input('alt', sql.NVarChar(300), altText)
        .input('caption', sql.NVarChar(500), caption)
        .input('credit', sql.NVarChar(300), sourceCredit)
        .input('license', sql.NVarChar(300), licenseInfo)
        .input('tag', sql.NVarChar(80), categoryTag)
        .input('uid', sql.BigInt, actor.id)
        .query(
          d.isPg
            ? `INSERT INTO file_asset(storage_key,sha256,mime_type,size_bytes,uploaded_at,asset_kind,alt_text,caption,source_credit,license_info,category_tag,created_by)
               VALUES(@key,@hash,@mime,@bytes,NOW(),@kind,@alt,@caption,@credit,@license,@tag,@uid) RETURNING id;`
            : `INSERT INTO dbo.file_asset(storage_key,sha256,mime_type,size_bytes,uploaded_at,asset_kind,alt_text,caption,source_credit,license_info,category_tag,created_by)
               VALUES(@key,@hash,@mime,@bytes,SYSUTCDATETIME(),@kind,@alt,@caption,@credit,@license,@tag,@uid);
               SELECT CONVERT(BIGINT, SCOPE_IDENTITY()) AS id;`
        );
      assetId = Number(ins.recordset[0].id);
    }

    return {
      ok: true,
      id: assetId,
      src: `/api/media/file/${assetId}`,
      mimeType,
      sizeBytes: buf.length,
      altText,
      caption,
      sourceCredit,
      licenseInfo,
      assetKind,
    };
  }

  async getVersionMedia(rawVersionId: string) {
    const versionId = ensureId(rawVersionId, 'Mã phiên bản');
    try {
      const d = this.db.dialect;
      const res = await this.db.request().input('vid', sql.BigInt, versionId).query(`
        SELECT id, file_asset_id AS "fileAssetId", external_url AS "externalUrl",
               media_role AS "mediaRole", sort_order AS "sortOrder",
               alt_text AS "altText", caption, source_credit AS "sourceCredit",
               license_info AS "licenseInfo", is_cover_document AS "isCoverDocument"
        FROM ${d.tbl('knowledge_version_media')}
        WHERE version_id = @vid
        ORDER BY media_role DESC, sort_order ASC, id ASC;
      `);
      const rows: Array<Record<string, unknown> & { src: string }> =
        (res.recordset as Array<Record<string, unknown>>).map((r) => ({
          ...r,
          src: r.fileAssetId ? `/api/media/file/${r.fileAssetId}` : String(r.externalUrl ?? ''),
        }));
      return {
        versionId,
        thumbnail: rows.find((r) => r.mediaRole === 'thumbnail') ?? null,
        inlineImages: rows.filter((r) => r.mediaRole === 'inline'),
      };
    } catch {
      return { versionId, thumbnail: null, inlineImages: [] };
    }
  }

  async saveVersionMedia(rawVersionId: string, actor: Identity, body: Record<string, unknown>) {
    if (!actor.roles.some((r) => WRITERS.has(r))) {
      throw new ForbiddenException('Chỉ Biên tập viên hoặc Quản trị viên mới được cập nhật hình ảnh minh họa');
    }
    const versionId = ensureId(rawVersionId, 'Mã phiên bản');
    const thumbnail = (body.thumbnail && typeof body.thumbnail === 'object')
      ? body.thumbnail as Record<string, unknown>
      : null;
    const inlineRaw = Array.isArray(body.inlineImages) ? body.inlineImages.slice(0, 12) : [];

    const validateEntry = (entry: Record<string, unknown>) => {
      const assetId = entry.fileAssetId ? ensureId(String(entry.fileAssetId), 'Mã tệp ảnh') : null;
      const externalUrl = entry.externalUrl ? String(entry.externalUrl).trim().slice(0, 500) : null;
      if (!assetId && (!externalUrl || !isSafeMediaUrl(externalUrl))) {
        throw new BadRequestException('Đường dẫn ảnh minh họa không hợp lệ');
      }
      const altText = String(entry.altText ?? '').trim().slice(0, 300);
      if (altText.length < 3) {
        throw new BadRequestException('Văn bản thay thế (alt text) tối thiểu 3 ký tự');
      }
      return {
        fileAssetId: assetId,
        externalUrl: assetId ? null : externalUrl,
        altText,
        caption: String(entry.caption ?? '').trim().slice(0, 500) || null,
        sourceCredit: String(entry.sourceCredit ?? '').trim().slice(0, 300) || null,
        licenseInfo: String(entry.licenseInfo ?? '').trim().slice(0, 300) || null,
        isCoverDocument: entry.isCoverDocument === true,
      };
    };

    const validatedThumb = thumbnail && (thumbnail.fileAssetId || thumbnail.externalUrl)
      ? validateEntry(thumbnail)
      : null;
    const validatedInline = inlineRaw
      .filter((x) => x && typeof x === 'object')
      .map((x) => validateEntry(x as Record<string, unknown>));

    const d = this.db.dialect;
    return this.db.transaction(async (req) => {
      await req().input('vid', sql.BigInt, versionId).query(
        `DELETE FROM ${d.tbl('knowledge_version_media')} WHERE version_id = @vid;`
      );
      if (validatedThumb) {
        await req()
          .input('vid', sql.BigInt, versionId)
          .input('fid', sql.BigInt, validatedThumb.fileAssetId)
          .input('url', sql.NVarChar(500), validatedThumb.externalUrl)
          .input('alt', sql.NVarChar(300), validatedThumb.altText)
          .input('cap', sql.NVarChar(500), validatedThumb.caption)
          .input('credit', sql.NVarChar(300), validatedThumb.sourceCredit)
          .input('lic', sql.NVarChar(300), validatedThumb.licenseInfo)
          .input('cov', d.isPg ? sql.Bit : sql.Bit, validatedThumb.isCoverDocument ? 1 : 0)
          .input('uid', sql.BigInt, actor.id)
          .query(`
            INSERT INTO ${d.tbl('knowledge_version_media')}
              (version_id, file_asset_id, external_url, media_role, sort_order, alt_text, caption, source_credit, license_info, is_cover_document, created_by)
            VALUES (@vid, @fid, @url, 'thumbnail', 0, @alt, @cap, @credit, @lic, ${d.isPg ? '(@cov::int = 1)' : '@cov'}, @uid);
          `);
      }
      for (let i = 0; i < validatedInline.length; i += 1) {
        const item = validatedInline[i];
        await req()
          .input('vid', sql.BigInt, versionId)
          .input('fid', sql.BigInt, item.fileAssetId)
          .input('url', sql.NVarChar(500), item.externalUrl)
          .input('ord', sql.Int, i)
          .input('alt', sql.NVarChar(300), item.altText)
          .input('cap', sql.NVarChar(500), item.caption)
          .input('credit', sql.NVarChar(300), item.sourceCredit)
          .input('lic', sql.NVarChar(300), item.licenseInfo)
          .input('cov', sql.Bit, item.isCoverDocument ? 1 : 0)
          .input('uid', sql.BigInt, actor.id)
          .query(`
            INSERT INTO ${d.tbl('knowledge_version_media')}
              (version_id, file_asset_id, external_url, media_role, sort_order, alt_text, caption, source_credit, license_info, is_cover_document, created_by)
            VALUES (@vid, @fid, @url, 'inline', @ord, @alt, @cap, @credit, @lic, ${d.isPg ? '(@cov::int = 1)' : '@cov'}, @uid);
          `);
      }
      return { ok: true, versionId, thumbnail: validatedThumb, inlineCount: validatedInline.length };
    });
  }
}

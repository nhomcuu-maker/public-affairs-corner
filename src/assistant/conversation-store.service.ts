import { BadRequestException, ForbiddenException, Injectable } from '@nestjs/common';
import { createHash } from 'node:crypto';
import * as sql from '../database/db-types';
import { DatabaseService } from '../database/database.service';
import { redactSecrets } from './assistant.logic';

export const CONVERSATION_RETENTION_DAYS = 180;
export const DEFAULT_CONSENT_VERSION = 'v1-180d';

export interface SaveTurnInput {
  saveConversation: boolean;
  consentGiven: boolean;
  consentVersion?: string;
  clientToken?: string;
  conversationId?: number;
  userId?: number | null;
  userText: string;
  assistantText: string;
}

export interface SavedConversationMeta {
  conversationId: number;
  retentionDays: number;
  anonymous: boolean;
}

function sha256(value: string): Buffer {
  return createHash('sha256').update(value, 'utf8').digest();
}

function validClientToken(raw: unknown): string {
  const token = typeof raw === 'string' ? raw.trim() : '';
  if (token.length < 16 || token.length > 128 || !/^[A-Za-z0-9_-]+$/.test(token)) {
    throw new BadRequestException('Mã phiên hội thoại không hợp lệ.');
  }
  return token;
}

@Injectable()
export class ConversationStoreService {
  constructor(private readonly db: DatabaseService) {}

  async saveTurn(input: SaveTurnInput): Promise<SavedConversationMeta | null> {
    if (!input.saveConversation || !input.consentGiven) {
      return null;
    }
    const userId = input.userId && Number.isInteger(input.userId) && input.userId > 0 ? input.userId : null;
    const token = userId && !input.clientToken ? 'user-' + String(userId).padStart(12, '0') : validClientToken(input.clientToken);
    const tokenHash = sha256(token);
    const consentVersion = (input.consentVersion || DEFAULT_CONSENT_VERSION).trim().slice(0, 40) || DEFAULT_CONSENT_VERSION;
    const safeUser = redactSecrets(input.userText).slice(0, 2000);
    const safeAssistant = redactSecrets(input.assistantText).slice(0, 4000);
    const d = this.db.dialect;

    const conversationId = await this.db.transaction(async (req) => {
      let convId = Number(input.conversationId || 0);
      let nextSeq = 1;

      if (convId > 0) {
        const ownerCond = userId
          ? `(client_token_hash = @tokenHash OR user_id = @uid)`
          : `client_token_hash = @tokenHash`;
        const qReq = req().input('cid', sql.BigInt, convId).input('tokenHash', sql.VarBinary(32), tokenHash);
        if (userId) qReq.input('uid', sql.BigInt, userId);
        const existing = await qReq.query(`
            SELECT ${d.top1Head} id
            FROM ${d.tbl('conversation')}
            WHERE id = @cid AND ${ownerCond} AND retention_until > ${d.now}
            ${d.limit1Tail};
          `);
        if (!existing.recordset.length) {
          convId = 0;
        } else {
          const seqRes = await req()
            .input('cid', sql.BigInt, convId)
            .query(`SELECT COALESCE(MAX(sequence_no), 0) AS "maxSeq" FROM ${d.tbl('message')} WHERE conversation_id = @cid;`);
          nextSeq = Number(seqRes.recordset[0]?.maxSeq ?? 0) + 1;
        }
      }

      if (convId <= 0) {
        const insertConvSql = d.isPg
          ? `INSERT INTO conversation (user_id, started_at, retention_until, client_token_hash, consent_given_at, consent_version)
             VALUES (@uid, NOW(), NOW() + INTERVAL '180 days', @tokenHash, NOW(), @consentVersion)
             RETURNING id;`
          : `INSERT INTO ${d.tbl('conversation')} (user_id, started_at, retention_until, client_token_hash, consent_given_at, consent_version)
             VALUES (@uid, SYSUTCDATETIME(), DATEADD(DAY, 180, SYSUTCDATETIME()), @tokenHash, SYSUTCDATETIME(), @consentVersion);
             SELECT CONVERT(BIGINT, SCOPE_IDENTITY()) AS id;`;
        const created = await req()
          .input('uid', sql.BigInt, userId)
          .input('tokenHash', sql.VarBinary(32), tokenHash)
          .input('consentVersion', sql.NVarChar(40), consentVersion)
          .query(insertConvSql);
        convId = Number(created.recordset[0].id);
        nextSeq = 1;
      }

      await req()
        .input('cid', sql.BigInt, convId)
        .input('seq', sql.Int, nextSeq)
        .input('txt', sql.NVarChar(4000), safeUser)
        .query(`
          INSERT INTO ${d.tbl('message')} (conversation_id, sequence_no, sender_role, message_text, sent_at)
          VALUES (@cid, @seq, 'user', @txt, ${d.now});
        `);

      await req()
        .input('cid', sql.BigInt, convId)
        .input('seq', sql.Int, nextSeq + 1)
        .input('txt', sql.NVarChar(4000), safeAssistant)
        .query(`
          INSERT INTO ${d.tbl('message')} (conversation_id, sequence_no, sender_role, message_text, sent_at)
          VALUES (@cid, @seq, 'assistant', @txt, ${d.now});
        `);

      return convId;
    });

    return {
      conversationId,
      retentionDays: CONVERSATION_RETENTION_DAYS,
      anonymous: !userId,
    };
  }

  async listUserHistory(userId: number, requestedConvId?: number | null): Promise<{
    conversationId: number | null;
    conversations: Array<{ id: number; startedAt: string; title: string }>;
    messages: Array<{ role: string; text: string }>;
  }> {
    const d = this.db.dialect;
    const convs = await this.db.request()
      .input('uid', sql.BigInt, userId)
      .query(`
        SELECT ${d.topHead(15)} c.id, c.started_at AS "startedAt",
               (SELECT ${d.top1Head} m.message_text FROM ${d.tbl('message')} m
                WHERE m.conversation_id = c.id AND m.sender_role = 'user'
                ORDER BY m.sequence_no ASC ${d.limit1Tail}) AS title
        FROM ${d.tbl('conversation')} c
        WHERE c.user_id = @uid AND c.retention_until > ${d.now}
        ORDER BY c.started_at DESC, c.id DESC
        ${d.limitTail(15)};
      `);
    const conversations = (convs.recordset as Array<{ id: number; startedAt: unknown; title: string | null }>).map(c => ({
      id: Number(c.id),
      startedAt: c.startedAt instanceof Date ? c.startedAt.toISOString() : String(c.startedAt ?? ''),
      title: String(c.title || 'Cuộc trò chuyện').slice(0, 70),
    }));
    if (!conversations.length) return { conversationId: null, conversations: [], messages: [] };
    const targetId = requestedConvId && conversations.some(c => c.id === requestedConvId)
      ? requestedConvId
      : conversations[0].id;
    const msgs = await this.db.request()
      .input('cid', sql.BigInt, targetId)
      .query(`
        SELECT sender_role AS role, message_text AS text
        FROM ${d.tbl('message')}
        WHERE conversation_id = @cid
        ORDER BY sequence_no ASC;
      `);
    return {
      conversationId: targetId,
      conversations,
      messages: (msgs.recordset as Array<{ role: string; text: string }>).map(m => ({
        role: String(m.role),
        text: String(m.text),
      })),
    };
  }

  async deleteConversation(conversationIdRaw: unknown, clientTokenRaw: unknown, userId?: number | null): Promise<{ ok: true }> {
    const d = this.db.dialect;
    const uid = userId && Number.isInteger(userId) && userId > 0 ? userId : null;

    if (uid && (conversationIdRaw === undefined || conversationIdRaw === null)) {
      const list = await this.db.request()
        .input('uid', sql.BigInt, uid)
        .query(`SELECT id FROM ${d.tbl('conversation')} WHERE user_id = @uid;`);
      for (const row of list.recordset as Array<{ id: number }>) {
        await this.db.request()
          .input('cid', sql.BigInt, Number(row.id))
          .input('uid', sql.BigInt, uid)
          .query(
            d.isPg
              ? `SELECT usp_delete_conversation(@cid, NULL, @uid, 'nguoi_dung_yeu_cau');`
              : `EXEC dbo.usp_delete_conversation @conversation_id = @cid, @client_token_hash = NULL, @actor_user_id = @uid, @reason = N'nguoi_dung_yeu_cau';`,
          );
      }
      return { ok: true };
    }

    const conversationId = Number(conversationIdRaw);
    if (!Number.isInteger(conversationId) || conversationId <= 0) {
      throw new BadRequestException('Mã hội thoại không hợp lệ.');
    }
    const tokenHash = uid ? null : sha256(validClientToken(clientTokenRaw));

    try {
      await this.db.request()
        .input('cid', sql.BigInt, conversationId)
        .input('tokenHash', sql.VarBinary(32), tokenHash)
        .input('uid', sql.BigInt, uid)
        .query(
          d.isPg
            ? `SELECT usp_delete_conversation(@cid, @tokenHash, @uid, 'nguoi_dung_yeu_cau');`
            : `EXEC dbo.usp_delete_conversation @conversation_id = @cid, @client_token_hash = @tokenHash, @actor_user_id = @uid, @reason = N'nguoi_dung_yeu_cau';`,
        );
      return { ok: true };
    } catch (err) {
      const msg = (err as Error).message || '';
      if (/56160|56162|Not authorized|not found/i.test(msg)) {
        throw new ForbiddenException('Không tìm thấy hội thoại hoặc bạn không có quyền xóa.');
      }
      throw err;
    }
  }
}

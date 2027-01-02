import { Injectable, Logger } from '@nestjs/common';
import * as sql from '../database/db-types';
import { DatabaseService } from '../database/database.service';
import { redactSecrets } from './assistant.logic';

export interface RetrievalTraceCandidate {
  versionId?: number;
  businessCode: string;
  domain: string;
  score?: number;
  rank?: number;
}

export interface RetrievalTraceRejected {
  versionId?: number;
  businessCode: string;
  domain: string;
  reason: string;
}

export interface RetrievalTraceInput {
  mode: 'PUBLISHED_ONLY' | 'STAFF_DRAFT_PREVIEW';
  requestKind: 'SAFETY_GUIDANCE' | 'OUT_OF_SCOPE' | 'NEEDS_CLARIFICATION' | 'RETRIEVAL_ONLY' | 'AI_GENERATED' | 'PROVIDER_UNAVAILABLE';
  durationMs: number;
  detectedDomain: string;
  detectedIntent: string;
  question: string;
  contextualQuestion: string;
  retrievedCandidates: RetrievalTraceCandidate[];
  selectedEvidence: Array<{ id: string; businessCode: string; domain: string; reviewLabel?: string }>;
  rejectedCandidates: RetrievalTraceRejected[];
  modelStatus: 'skipped' | 'succeeded' | 'retry_succeeded' | 'invalid_json' | 'no_support' | 'provider_error';
  errorType?: string | null;
  conversationId?: number | null;
}

export interface RetrievalTraceRecord extends Omit<RetrievalTraceInput, 'question' | 'contextualQuestion' | 'conversationId'> {
  id: number;
  recordedAt: string;
  questionRedacted: string;
  contextualQuestionRedacted: string;
}

const MAX_MEMORY_LOGS = 200;

@Injectable()
export class RetrievalLogService {
  private readonly logger = new Logger(RetrievalLogService.name);
  private readonly buffer: RetrievalTraceRecord[] = [];
  private seq = 1;

  constructor(private readonly db?: DatabaseService) {}

  async record(input: RetrievalTraceInput): Promise<void> {
    const rec: RetrievalTraceRecord = {
      id: this.seq++,
      recordedAt: new Date().toISOString(),
      mode: input.mode,
      requestKind: input.requestKind,
      durationMs: Math.max(0, Math.round(input.durationMs)),
      detectedDomain: input.detectedDomain,
      detectedIntent: input.detectedIntent,
      questionRedacted: redactSecrets(input.question).slice(0, 240),
      contextualQuestionRedacted: redactSecrets(input.contextualQuestion).slice(0, 240),
      retrievedCandidates: input.retrievedCandidates.slice(0, 12),
      selectedEvidence: input.selectedEvidence.slice(0, 6),
      rejectedCandidates: input.rejectedCandidates.slice(0, 20),
      modelStatus: input.modelStatus,
      errorType: input.errorType ? String(input.errorType).slice(0, 80) : null,
    };

    this.buffer.push(rec);
    if (this.buffer.length > MAX_MEMORY_LOGS) {
      this.buffer.splice(0, this.buffer.length - MAX_MEMORY_LOGS);
    }

    if (process.env.AI_DEBUG_FORMAT === '1') {
      this.logger.log('RETRIEVAL_TRACE ' + JSON.stringify(rec));
    }

    // Best-effort ghi vào bảng retrieval_run hiện có khi đã có hội thoại được người dùng đồng ý lưu.
    // Bảng retrieval_run có ràng buộc FK tới query_analysis(id) và conversation(id),
    // nên chỉ ghi khi conversationId hợp lệ và đã có message user gần nhất để không vi phạm schema.
    if (this.db && input.conversationId && Number.isInteger(input.conversationId) && input.conversationId > 0) {
      await this.persistToDb(input.conversationId, rec).catch((err) => {
        this.logger.warn(`Không ghi được retrieval_run: ${(err as Error).message}`);
      });
    }
  }

  private async persistToDb(conversationId: number, rec: RetrievalTraceRecord): Promise<void> {
    if (!this.db) return;
    const d = this.db.dialect;
    const filterJson = JSON.stringify({
      mode: rec.mode,
      requestKind: rec.requestKind,
      detectedDomain: rec.detectedDomain,
      detectedIntent: rec.detectedIntent,
      durationMs: rec.durationMs,
      modelStatus: rec.modelStatus,
      errorType: rec.errorType,
      retrievedCount: rec.retrievedCandidates.length,
      selectedCodes: rec.selectedEvidence.map((e) => e.businessCode),
      rejected: rec.rejectedCandidates,
    });

    await this.db.transaction(async (req) => {
      const msgRes = await req()
        .input('cid', sql.BigInt, conversationId)
        .query(`
          SELECT ${d.top1Head} id
          FROM ${d.tbl('message')}
          WHERE conversation_id = @cid AND sender_role = 'user'
          ORDER BY sequence_no DESC
          ${d.limit1Tail};
        `);
      const userMessageId = Number(msgRes.recordset[0]?.id ?? 0);
      if (!userMessageId) return;

      const qaSql = d.isPg
        ? `INSERT INTO query_analysis (conversation_id, user_message_id, user_role, normalized_query, requested_as_of, analyzed_at)
           VALUES (@cid, @mid, 'user', @nq, ${d.vnDate}, NOW())
           RETURNING id;`
        : `INSERT INTO ${d.tbl('query_analysis')} (conversation_id, user_message_id, user_role, normalized_query, requested_as_of, analyzed_at)
           VALUES (@cid, @mid, 'user', @nq, ${d.vnDate}, SYSUTCDATETIME());
           SELECT CONVERT(BIGINT, SCOPE_IDENTITY()) AS id;`;
      const qaRes = await req()
        .input('cid', sql.BigInt, conversationId)
        .input('mid', sql.BigInt, userMessageId)
        .input('nq', sql.NVarChar(240), rec.contextualQuestionRedacted)
        .query(qaSql);
      const queryId = Number(qaRes.recordset[0]?.id ?? 0);
      if (!queryId) return;

      const runStatus = rec.modelStatus === 'provider_error' ? 'failed' : 'completed';
      await req()
        .input('qid', sql.BigInt, queryId)
        .input('cid', sql.BigInt, conversationId)
        .input('strategy', sql.NVarChar(60), 'RULE_BASED_LEXICAL_V1')
        .input('modelRev', sql.NVarChar(120), process.env.AI_MODEL?.trim().slice(0, 120) || null)
        .input('idxRev', sql.NVarChar(60), 'sql-live-v1')
        .input('fjson', sql.NVarChar(sql.MAX), filterJson)
        .input('topk', sql.Int, Math.max(1, rec.retrievedCandidates.length || 8))
        .input('rstatus', sql.NVarChar(30), runStatus)
        .query(`
          INSERT INTO ${d.tbl('retrieval_run')}
            (query_id, conversation_id, strategy, model_revision, index_revision, filter_json, top_k, run_status, started_at, completed_at)
          VALUES
            (@qid, @cid, @strategy, @modelRev, @idxRev, @fjson, @topk, @rstatus, ${d.now}, ${d.now});
        `);
    });
  }

  listRecent(limit = 50): { count: number; items: RetrievalTraceRecord[] } {
    const safeLimit = Math.min(Math.max(1, Number(limit) || 50), MAX_MEMORY_LOGS);
    const items = this.buffer.slice(-safeLimit).reverse();
    return { count: items.length, items };
  }
}

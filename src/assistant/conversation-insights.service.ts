import { Injectable } from '@nestjs/common';
import { DatabaseService } from '../database/database.service';
import { fold } from '../search/search.logic';

export interface ConversationInsightsResult {
  enabled: boolean;
  unansweredQuestions: Array<{ question: string; count: number }>;
  abbreviationSuggestions: Array<{ token: string; count: number }>;
  faqSuggestions: Array<{ question: string; count: number }>;
}

const KNOWN_COMMON_WORDS = new Set([
  'toi', 'ban', 'minh', 'cho', 'hoi', 'cua', 'nhu', 'the', 'nao', 'lam', 'sao',
  'khi', 'nao', 'neu', 'thi', 'duoc', 'khong', 'co', 'can', 'gi', 'o', 'dau',
  'tai', 've', 'voi', 'va', 'hay', 'la', 'ma', 'da', 'se', 'dang', 'bi', 'bi',
  'nop', 'ho', 'so', 'giay', 'to', 'muc', 'phi', 'le', 'phi', 'tien', 'bao',
  'lau', 'qua', 'han', 'luat', 'nghi', 'dinh', 'thong', 'tu', 'uy', 'ban',
]);

@Injectable()
export class ConversationInsightsService {
  constructor(private readonly db: DatabaseService) {}

  isEnabled(): boolean {
    return process.env.ENABLE_CONVERSATION_INSIGHTS !== 'false';
  }

  async analyze(limitRows = 500): Promise<ConversationInsightsResult> {
    if (!this.isEnabled()) {
      return {
        enabled: false,
        unansweredQuestions: [],
        abbreviationSuggestions: [],
        faqSuggestions: [],
      };
    }

    const d = this.db.dialect;
    const lim = Math.max(10, Math.min(2000, Number(limitRows) || 500));
    const res = await this.db.request().query(`
      SELECT ${d.topHead(lim)} m.conversation_id AS "conversationId",
             m.sequence_no AS "sequenceNo",
             m.sender_role AS "senderRole",
             m.message_text AS "messageText"
      FROM ${d.tbl('message')} m
      JOIN ${d.tbl('conversation')} c ON c.id = m.conversation_id
      WHERE c.consent_given_at IS NOT NULL
        AND c.retention_until > ${d.now}
        AND m.message_text IS NOT NULL
      ORDER BY m.conversation_id DESC, m.sequence_no ASC
      ${d.limitTail(lim)};
    `);

    const rows = res.recordset as Array<{
      conversationId: number;
      sequenceNo: number;
      senderRole: string;
      messageText: string;
    }>;

    const unansweredMap = new Map<string, { question: string; count: number }>();
    const faqMap = new Map<string, { question: string; count: number }>();
    const abbrMap = new Map<string, number>();

    for (let i = 0; i < rows.length; i += 1) {
      const cur = rows[i];
      if (cur.senderRole !== 'user') continue;
      const text = String(cur.messageText || '').trim();
      if (text.length < 5) continue;

      const norm = fold(text).replace(/\s+/g, ' ').trim();
      const faqEntry = faqMap.get(norm) ?? { question: text, count: 0 };
      faqEntry.count += 1;
      faqMap.set(norm, faqEntry);

      for (const rawTok of text.split(/[\s,.;:!?()]+/)) {
        const tok = rawTok.trim();
        if (tok.length < 2 || tok.length > 6) continue;
        const fTok = fold(tok);
        if (!/^[a-z0-9]{2,6}$/.test(fTok)) continue;
        if (KNOWN_COMMON_WORDS.has(fTok)) continue;
        if (tok === tok.toUpperCase() || /^(?:ko|dc|dk|tthc|bhxh|bhyt|bhtn|cccd|cmnd|ubnd|ktx|nvqs)$/i.test(fTok)) {
          abbrMap.set(fTok, (abbrMap.get(fTok) ?? 0) + 1);
        }
      }

      const next = rows[i + 1];
      if (next && next.conversationId === cur.conversationId && next.senderRole === 'assistant') {
        const replyFold = fold(String(next.messageText || ''));
        if (
          /(?:thieu can cu|chua tim thay|chua co nguon|chua du dieu kien|ngoai pham vi)/.test(
            replyFold,
          )
        ) {
          const uEntry = unansweredMap.get(norm) ?? { question: text, count: 0 };
          uEntry.count += 1;
          unansweredMap.set(norm, uEntry);
        }
      }
    }

    const unansweredQuestions = [...unansweredMap.values()]
      .sort((a, b) => b.count - a.count)
      .slice(0, 20);
    const abbreviationSuggestions = [...abbrMap.entries()]
      .filter(([, count]) => count >= 2)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 20)
      .map(([token, count]) => ({ token, count }));
    const faqSuggestions = [...faqMap.values()]
      .filter((x) => x.count >= 2)
      .sort((a, b) => b.count - a.count)
      .slice(0, 15);

    return {
      enabled: true,
      unansweredQuestions,
      abbreviationSuggestions,
      faqSuggestions,
    };
  }
}

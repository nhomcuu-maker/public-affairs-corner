/** Grounded assistant: source-aware retrieval with optional model synthesis. */
import { Injectable, Logger, ServiceUnavailableException } from '@nestjs/common';
import { SearchService } from '../search/search.service';
import { catalogEvidence } from './assistant.catalog';
import {
  AssistantEvidence, answerResponseFormat, createSystemPrompt, enforceSafetyFloor, evidenceFromSearch,
  modelFoundNoSupport, parseModelAnswer, redactSecrets, retrievalFallback, selectModelEvidence, validateQuestion,
} from './assistant.logic';
import { fakeAppScamGuidance, policeImpersonationGuidance, citizenEmergencyFirstAid, evidenceMatchesQuestion, filterMixedQuestion, financialEmergencyFirstAid, otpFirstAid, readRecentQuestions, resolveFollowUpQuestion, routeScope, scopeReply, scamClarification, shouldClarifyScam, gdsEvidenceFits, gdsTrustedEvidence, gdsSafeGuidance, gdsUnsupportedClaim } from './assistant.triage';
import { ConversationStoreService } from './conversation-store.service';
import { classifyIntent, isConfidentDomain, rescueUnclearQuestion } from './intent-classifier';

/** Chờ tối đa bấy nhiêu giây khi nhà cung cấp AI báo hết hạn mức phút; lâu hơn thì hiện kết quả tra cứu. */
const MAX_RATE_LIMIT_WAIT_SECONDS = 20;

@Injectable()
export class AssistantService {
  private readonly logger = new Logger(AssistantService.name);
  constructor(
    private readonly search: SearchService,
    private readonly conversationStore?: ConversationStoreService,
  ) {}

  async listUserHistory(userId: number, conversationId?: number | null) {
    if (!this.conversationStore) return { conversationId: null, conversations: [], messages: [] };
    return this.conversationStore.listUserHistory(userId, conversationId);
  }

  async deleteConversation(conversationId: unknown, clientToken: unknown, userId?: number | null): Promise<{ ok: true }> {
    if (!this.conversationStore) return { ok: true };
    return this.conversationStore.deleteConversation(conversationId, clientToken, userId);
  }

  async ask(body: Record<string, unknown>, staff: boolean, userId?: number | null) {
    const result = await this.askCore(body, staff);
    if (body.saveConversation === true && body.consentGiven === true && this.conversationStore) {
      try {
        const answerSummary =
          result && typeof result.answer === 'object' && result.answer && 'summary' in result.answer
            ? String((result.answer as { summary?: unknown }).summary ?? '')
            : '';
        const saved = await this.conversationStore.saveTurn({
          saveConversation: true,
          consentGiven: true,
          consentVersion: typeof body.consentVersion === 'string' ? body.consentVersion : undefined,
          clientToken: typeof body.clientToken === 'string' ? body.clientToken : undefined,
          conversationId: typeof body.conversationId === 'number' ? body.conversationId : undefined,
          userId: userId ?? null,
          userText: String(body.question ?? ''),
          assistantText: answerSummary,
        });
        if (saved) {
          return { ...result, conversation: saved };
        }
      } catch (err) {
        this.logger.warn(`Không lưu được hội thoại ẩn danh: ${(err as Error).message}`);
      }
    }
    return result;
  }

  private async askCore(body: Record<string, unknown>, staff: boolean) {
    const question = validateQuestion(body.question);
    const domain = body.domain === undefined ? 'ALL' : body.domain;
    if (!['ALL', 'LEGAL', 'ADMIN', 'SCAM'].includes(String(domain)))
      throw new Error('Lĩnh vực không hợp lệ.');
    const safeQuestion = redactSecrets(question);
    const recent = readRecentQuestions(body.history).map(redactSecrets);
    const citizenEmergency = citizenEmergencyFirstAid(safeQuestion);
    if (citizenEmergency) return {
      mode: staff ? 'STAFF_DRAFT_PREVIEW' : 'PUBLISHED_ONLY', status: 'SAFETY_GUIDANCE',
      modelActive: false, intent: 'SAFETY', urgentSafety: true,
      missingInformation: [], evidence: [], links: [], answer: citizenEmergency,
      disclaimer: 'Hướng dẫn an toàn ban đầu, không thay thế cơ quan cứu hộ hoặc nhân viên y tế.',
    };
    const ruleScope = routeScope(safeQuestion, recent);
    // Luật không nhận ra chủ đề: hỏi mô hình trước khi bắt người dân nói lại.
    const rescued = ruleScope === 'CLARIFY_SCOPE' ? rescueUnclearQuestion(safeQuestion) : null;
    const scope = !rescued ? ruleScope : rescued === 'OUT_OF_SCOPE' ? 'OUT_OF_SCOPE' : 'IN_SCOPE';
    // Never depend on SQL Server or a live LLM to provide time-critical OTP first aid.
    const otpSafety = financialEmergencyFirstAid(safeQuestion, recent) || otpFirstAid(safeQuestion, recent);
    if (otpSafety) return {
      mode: staff ? 'STAFF_DRAFT_PREVIEW' : 'PUBLISHED_ONLY', status: 'SAFETY_GUIDANCE',
      modelActive: false, intent: 'SAFETY', urgentSafety: true,
      missingInformation: otpSafety.conditions, evidence: [], links: [], answer: otpSafety,
      disclaimer: 'Hướng dẫn bảo vệ tài khoản ban đầu; không phải kết luận rằng cá nhân hoặc tổ chức đã lừa đảo.',
    };
    const fakeApp = fakeAppScamGuidance(safeQuestion);
    if (fakeApp) return {
      mode: staff ? 'STAFF_DRAFT_PREVIEW' : 'PUBLISHED_ONLY', status: 'SAFETY_GUIDANCE',
      modelActive: false, intent: 'SAFETY', urgentSafety: true,
      missingInformation: fakeApp.conditions, evidence: [], links: [], answer: fakeApp,
      disclaimer: 'Hướng dẫn tự bảo vệ ban đầu; không phải kết luận rằng cá nhân hoặc tổ chức cụ thể đã lừa đảo.',
    };
    const police = policeImpersonationGuidance(safeQuestion);
    if (police) return {
      mode: staff ? 'STAFF_DRAFT_PREVIEW' : 'PUBLISHED_ONLY', status: 'SAFETY_GUIDANCE',
      modelActive: false, intent: 'SAFETY', urgentSafety: true,
      missingInformation: police.conditions, evidence: [], links: [], answer: police,
      disclaimer: 'Hướng dẫn tự bảo vệ ban đầu; không phải kết luận rằng cá nhân hoặc tổ chức cụ thể đã lừa đảo.',
    };
    if (scope !== 'IN_SCOPE') return {
      mode: staff ? 'STAFF_DRAFT_PREVIEW' : 'PUBLISHED_ONLY',
      status: scope === 'OUT_OF_SCOPE' ? 'OUT_OF_SCOPE' : 'NEEDS_CLARIFICATION',
      modelActive: false, intent: 'GENERAL', urgentSafety: false,
      missingInformation: [], evidence: [], links: [], answer: scopeReply(scope),
      disclaimer: 'Trợ lý chỉ hỗ trợ pháp luật, quyền lợi, thủ tục hành chính và phòng tránh lừa đảo.',
    };
    const mixed = filterMixedQuestion(safeQuestion);
    const activeQuestion = mixed.hadFilteredPart ? mixed.sanitizedQuestion : safeQuestion;
    const contextualQuestion = resolveFollowUpQuestion(activeQuestion, recent);
    const clarification = shouldClarifyScam(activeQuestion, recent) || (rescued === 'SCAM' ? 'details' : null);
    if (clarification) {
      return {
        mode: staff ? 'STAFF_DRAFT_PREVIEW' : 'PUBLISHED_ONLY',
        status: 'NEEDS_CLARIFICATION', modelActive: false, intent: 'SAFETY',
        urgentSafety: true, missingInformation: [], evidence: [], links: [],
        answer: scamClarification(activeQuestion, clarification, staff),
        disclaimer: 'Đây là hướng dẫn xử lý ban đầu; không suy đoán thủ đoạn hay kết luận pháp lý.',
      };
    }
    const trainedIntent = classifyIntent(contextualQuestion);
    const result = await this.search.search({ q: contextualQuestion, domain, limit: '5' }, staff);
    const all = [...result.results, ...result.related];
    const excerpts = await this.search.excerptsForAssistant(all, staff, contextualQuestion);
    const amendByCode = new Map<string, Array<{ documentNumber: string; title: string; relationKind: string; effectiveOn: string }>>();
    const metaByCode = new Map<string, { reviewTrack?: string | null; seedApproved: boolean }>();
    for (const item of all as Array<{ businessCode?: string; reviewTrack?: string | null; seedApproved?: boolean; approvedByEmail?: string | null; amendments?: Array<{ documentNumber: string; title: string; relationKind: string; effectiveOn: string }> }>) {
      if (item.businessCode) {
        metaByCode.set(item.businessCode, { reviewTrack: item.reviewTrack, seedApproved: item.seedApproved === true || /^seed-.*@gocdansinh\.local$/i.test(String(item.approvedByEmail ?? '').trim()) });
        if (Array.isArray(item.amendments) && item.amendments.length) {
          amendByCode.set(item.businessCode, item.amendments);
        }
      }
    }
    const sqlEvidence = evidenceFromSearch(result, excerpts, staff)
      .filter(e => evidenceMatchesQuestion(contextualQuestion, e))
      // Câu do mô hình cứu không có từ khóa chủ đề, nên tài liệu phải khớp từ khóa chặt như nguồn tham khảo ngoài.
      .filter(e => !rescued || evidenceMatchesQuestion(contextualQuestion, { ...e, sourceStatus: 'reference_not_verified_in_sql' }))
      .map(e => {
        const ams = amendByCode.get(e.businessCode);
        const meta = metaByCode.get(e.businessCode);
        const seedApproved = meta?.seedApproved === true;
        const reviewLabel: 'Đã kiểm duyệt' | 'Phê duyệt nhanh' | 'Nguồn chính thống – chưa có người đối chiếu' =
          seedApproved
            ? 'Nguồn chính thống – chưa có người đối chiếu'
            : (meta?.reviewTrack === 'nhanh' || meta?.reviewTrack === 'fast_track')
              ? 'Phê duyệt nhanh'
              : (meta?.reviewTrack === 'xac_minh' || meta?.reviewTrack === 'verify_track')
                ? 'Đã kiểm duyệt'
                : (e.domain === 'ADMIN' ? 'Phê duyệt nhanh' : 'Đã kiểm duyệt');
        if (!ams?.length) return { ...e, reviewLabel };
        const note = ' [Đã sửa đổi một phần — trích kèm: ' + ams.map(a => `${a.documentNumber} (${a.relationKind})`).join('; ') + ']';
        return { ...e, reviewLabel, amendments: ams, summary: e.summary + note, excerpt: (e.excerpt || e.summary) + note };
      });
    // Official-site links are supplementary references only when SQL has no verified match, never overriding SQL publications.
    const referenceEvidence = (staff || sqlEvidence.length > 0) ? [] : catalogEvidence(contextualQuestion, String(domain), 0)
      .filter(e => evidenceMatchesQuestion(contextualQuestion, e));
    const evidence = [...sqlEvidence, ...referenceEvidence].filter(e => gdsEvidenceFits(contextualQuestion, e));
    const fallback = retrievalFallback(contextualQuestion, evidence, staff);
    const resolvedIntent = result.intent === 'GENERAL' && trainedIntent && isConfidentDomain(trainedIntent)
      ? trainedIntent.intent
      : result.intent;
    const base = {
      mode: staff ? 'STAFF_DRAFT_PREVIEW' : 'PUBLISHED_ONLY', retrieval: result.retrieval,
      intent: resolvedIntent,
      intentModel: trainedIntent ? { label: trainedIntent.label, confidence: trainedIntent.confidence, version: trainedIntent.modelVersion } : undefined,
      urgentSafety: result.urgentSafety, missingInformation: result.missingInformation,
      evidence: evidence.map(({ excerpt, ...rest }) => rest), links: result.links.slice(0, 12),
      disclaimer: staff
        ? 'CHỈ DÙNG NỘI BỘ: bản nháp và nguồn chưa xác minh; không phải tư vấn pháp lý hoặc kết luận chính thức.'
        : 'Trợ lý thông tin không thay thế cơ quan có thẩm quyền. Tài liệu SQL đã duyệt và liên kết tham khảo bên ngoài có trạng thái khác nhau; liên kết ngoài chưa được xác minh theo quy trình SQL.',
    };
    // GDS_FULLFIX_20261027: public legal information must not rely on unverified model memory.
    // Set AI_ALLOW_UNVERIFIED_GENERAL=1 ONLY for explicitly opted-in development experiments.
    const gdsVerified = evidence.filter(e => gdsTrustedEvidence(e));
    if (!staff && gdsVerified.length === 0 && process.env.AI_ALLOW_UNVERIFIED_GENERAL !== '1') {
      const focused = gdsSafeGuidance(contextualQuestion);
      const guardedAnswer = focused || fallback;
      return { ...base, evidence: [], links: [], status: 'RETRIEVAL_ONLY', modelActive: false,
        answer: { ...guardedAnswer, citationIds: [] },
        notice: 'Thiếu căn cứ: chưa có đoạn nguồn SQL đã công bố và được xác minh cho câu hỏi; hiển thị hướng dẫn an toàn, không khẳng định quy định.' };
    }
    // GDS_QUICKFIX_20261027: reference-only evidence cannot support freeform official legal guidance.
    // Return the grounded fallback *before* calling slow Ollama (the old guard below remains defensive).
    if (evidence.length && evidence.every(e => e.sourceStatus === 'reference_not_verified_in_sql')) {
      return { ...base, status: 'RETRIEVAL_ONLY', answer: fallback, modelActive: false,
        notice: 'Đã tìm thấy liên kết tham khảo liên quan nhưng chưa kiểm duyệt trong SQL; vui lòng kiểm tra tại nguồn.' };
    }
    // Lack of published evidence is NOT a reason to suppress the real model.
    // The model may offer non-authoritative general guidance but no legal specifics or fake citations.
    // Local Ollama needs no paid API key; the token 'ollama' is ignored by localhost.
    const local = process.env.AI_PROVIDER?.trim().toLowerCase() === 'ollama';
    const key = local ? 'ollama' : process.env.AI_API_KEY?.trim();
    const model = process.env.AI_MODEL?.trim();
    const draftsEnabled = process.env.AI_ALLOW_STAFF_DRAFTS === 'true';
    if (!key || !model || (staff && !draftsEnabled)) {
      return { ...base, status: 'RETRIEVAL_ONLY', answer: fallback, modelActive: false,
        notice: staff && !draftsEnabled ? 'AI chưa được phép sử dụng bản nháp; bật AI_ALLOW_STAFF_DRAFTS chỉ khi thử nghiệm nội bộ.'
          : 'Chưa cấu hình mô hình AI. Hãy chạy tools/ai/start-gds.ps1; hiện chỉ tra cứu dữ liệu.' };
    }
    // AI chỉ nhận vài tài liệu sát nhất. Người dân: chỉ lấy tài liệu đã đủ điều kiện làm căn cứ, nếu có.
    const usedEvidence = selectModelEvidence(contextualQuestion, !staff && gdsVerified.length ? gdsVerified : evidence);
    try {
      const raw = await this.generate(safeQuestion, recent, usedEvidence, staff, key, model);

let parsedBase = parseModelAnswer(raw, usedEvidence, staff);

// Thử loại bỏ phần văn bản thừa bao quanh đối tượng JSON.
// Vẫn phải qua parseModelAnswer để kiểm tra cấu trúc và citationIds.
if (!parsedBase) {
  const start = raw.indexOf('{');
  const end = raw.lastIndexOf('}');

  if (start >= 0 && end > start) {
    const candidate = raw.slice(start, end + 1);
    parsedBase = parseModelAnswer(candidate, usedEvidence, staff);
  }
}

// Nếu AI thiếu dẫn chứng, thử tạo lại một lần.
// Không tự động gán S1 cho nội dung chưa được chứng minh.
let retryRaw: string | null = null;
if (!parsedBase && evidence.length > 0) {
  const validCitationIds = usedEvidence.map(e => e.id);

  const citationReminder =
    safeQuestion +
    '\n\nYÊU CẦU KIỂM TRA DẪN CHỨNG:\n' +
    'Trả về đúng JSON theo cấu trúc đã yêu cầu.\n' +
    'Các mã dẫn chứng có thể sử dụng: ' +
    validCitationIds.join(', ') + '.\n' +
    'Chỉ đưa mã vào citationIds khi nội dung câu trả lời ' +
    'thực sự được tài liệu tương ứng hỗ trợ.\n' +
    'Nếu tài liệu không đủ để xác định điều kiện, hồ sơ, ' +
    'thời hạn hoặc quyền lợi cụ thể thì không được tự suy đoán.\n' +
    'Không tự tạo mã dẫn chứng mới.';

  retryRaw = await this.generate(
    citationReminder,
    recent,
    usedEvidence,
    staff,
    key,
    model,
  );

  parsedBase = parseModelAnswer(retryRaw, usedEvidence, staff);
}

// Chỉ bật khi kiểm thử nội bộ.
// Không ghi nội dung câu hỏi hoặc phản hồi AI vào log production.
if (process.env.AI_DEBUG_FORMAT === '1') {
  let format = 'INVALID_JSON';
  let keys: string[] = [];
  let citations: unknown = null;

  try {
    const obj = JSON.parse(raw) as Record<string, unknown>;
    format = 'VALID_JSON';
    keys = Object.keys(obj);
    citations = obj.citationIds;
  } catch {
    // JSON không hợp lệ.
  }

  const diagnostic = {
  format,
  keys,
  citations,
  expectedCitationIds: usedEvidence.map(e => e.id),
  acceptedAfterRetry: parsedBase !== null,
  responseLength: raw.length,
};

this.logger.log('AI_FORMAT_DIAGNOSTIC ' + JSON.stringify(diagnostic));
}
      // AI đọc tài liệu và trả lời rằng không tài liệu nào chứng minh được (citationIds rỗng):
      // không đem các tài liệu đó ra làm câu trả lời dự phòng, vì chúng không liên quan.
      if (!parsedBase && !staff && (modelFoundNoSupport(retryRaw) || (retryRaw === null && modelFoundNoSupport(raw)))) {
        const guided = gdsSafeGuidance(contextualQuestion) || retrievalFallback(contextualQuestion, [], staff);
        return { ...base, evidence: [], links: [], status: 'RETRIEVAL_ONLY', modelActive: false,
          answer: { ...guided, citationIds: [] },
          notice: 'Kho dữ liệu chưa có tài liệu đã kiểm duyệt trả lời đúng câu hỏi này; hiển thị hướng dẫn an toàn, không khẳng định quy định.' };
      }
      // Nếu AI vẫn không tạo được câu trả lời có dẫn chứng hợp lệ,
      // chỉ hiển thị tài liệu tham khảo, không tự suy đoán.
      if (!parsedBase && evidence.length) {
        return {
          ...base,
          status: 'RETRIEVAL_ONLY',
          answer: fallback,
          modelActive: false,
          notice:
            'AI chưa tạo được câu trả lời có dẫn chứng hợp lệ. ' +
            'Hệ thống hiển thị tài liệu tham khảo thay vì tự suy đoán.'
        };
      }
      // Nguồn tham khảo bên ngoài chưa kiểm duyệt SQL:
      // không công bố phần diễn giải tự do của AI như quy trình chính thức.
      const externalOnly =
        evidence.length > 0 &&
        evidence.every(
          e => e.sourceStatus === 'reference_not_verified_in_sql'
        );

      if (externalOnly) {
        return {
          ...base,
          status: 'RETRIEVAL_ONLY',
          answer: fallback,
          modelActive: false,
          notice:
            'Hệ thống đã tìm thấy tài liệu tham khảo và mã thủ tục liên quan. ' +
            'Nội dung nguồn chưa được kiểm duyệt trong SQL nên chưa thể ' +
            'xác nhận các bước thực hiện, điều kiện hoặc thời hạn cụ thể.'
        };
      }
      const parsed = parsedBase ? enforceSafetyFloor(safeQuestion, parsedBase) : null;
      if (!parsed) return { ...base, status: 'PROVIDER_UNAVAILABLE', answer: fallback, modelActive: false,
        notice: 'Mô hình không trả về JSON hợp lệ hoặc không dẫn nguồn phù hợp; đang hiển thị kết quả tra cứu dự phòng.' };
      if (!staff && gdsUnsupportedClaim(safeQuestion, parsed, usedEvidence)) {
        return { ...base, status: 'RETRIEVAL_ONLY', answer: fallback, modelActive: false,
          notice: 'Chi tiet dinh luong trong cau tra loi AI chua duoc chung minh boi tai lieu; su dung ket qua tra cuu.' };
      }
      return { ...base, status: 'AI_GENERATED', answer: parsed, modelActive: true,
        evidence: usedEvidence.map(({ excerpt, ...rest }) => rest), links: usedEvidence.length ? base.links : [],
        notice: usedEvidence.length
          ? (usedEvidence.some(e => e.sourceStatus === 'reference_not_verified_in_sql')
            ? 'AI tổng hợp từ tài liệu liên quan. Liên kết tham khảo bên ngoài chưa qua quy trình xác minh/công bố SQL; cần kiểm tra hiệu lực và nội dung tại nguồn.'
            : 'AI tổng hợp từ tài liệu đã công bố trong kho; nội dung có thể chưa đầy đủ, cần đối chiếu tại nguồn.')
          : 'AI trả lời hướng dẫn chung; kho dữ liệu hiện chưa có nguồn đã kiểm chứng cho câu hỏi này.' };
    } catch (error: unknown) {
      const reason = error instanceof Error ? error.name : 'UnknownError';
      this.logger.warn('Provider unavailable (' + reason + '); fallback to retrieval-only answer.');
      return { ...base, status: 'PROVIDER_UNAVAILABLE', answer: fallback, modelActive: false,
        notice: 'Dịch vụ AI hiện không phản hồi; hệ thống vẫn hiển thị thông tin tìm được và không tự tạo kết luận.' };
    }
  }

  private async generate(question: string, history: string[], evidence: AssistantEvidence[], staff: boolean, key: string, model: string): Promise<string> {
    const base = process.env.AI_BASE_URL?.trim() ||
      (process.env.AI_PROVIDER?.toLowerCase() === 'ollama' ? 'http://127.0.0.1:11434/v1' : 'https://api.openai.com/v1');
    const url = new URL(base.replace(/\/+$/, '') + '/chat/completions');
    if (url.protocol !== 'https:' && !(url.protocol === 'http:' && ['127.0.0.1', 'localhost', '::1'].includes(url.hostname)))
      throw new ServiceUnavailableException('AI_BASE_URL không hợp lệ.');
    // Chỉ gửi mã thủ tục thật (ví dụ 1.014748). Mã nội bộ GDS-... từng bị AI chép ra như mã thủ tục nhà nước.
    const context = evidence.map(e => ({ id: e.id, domain: e.domain,
      ...(/^\d+(?:\.\d+)+$/.test(e.businessCode) ? { businessCode: e.businessCode } : {}), title: e.title,
      summary: e.summary, excerpt: e.excerpt, sourceTitle: e.sourceTitle, sourceUrl: e.sourceUrl,
      sourceStatus: e.sourceStatus, editorialStatus: e.editorialStatus }));
    const payload = { model, messages: [
      { role: 'system', content: createSystemPrompt(staff) },
      { role: 'user', content: JSON.stringify({ question, recentUserMessages: history.slice(-10), mode: staff ? 'DRAFT_INTERNAL' : 'PUBLISHED_ONLY', evidence: context }) },
    ], temperature: 0.1, max_tokens: 900, response_format: answerResponseFormat(base, model) };
    const controller = new AbortController();
    // Local CPU inference can take longer than a remote model.
    const timeout = setTimeout(() => controller.abort(), process.env.AI_PROVIDER?.toLowerCase() === 'ollama' ? 180000 : 30000);
    try {
      const call = () => fetch(url.toString(), { method: 'POST', signal: controller.signal,
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + key }, body: JSON.stringify(payload) });
      let response = await call();
      // Gói miễn phí giới hạn token mỗi phút: nếu chỉ phải chờ ngắn thì chờ rồi gọi lại đúng một lần.
      if (response.status === 429) {
        const header = response.headers?.get('retry-after');
        const seconds = header ? Number(header) : NaN;
        if (seconds >= 0 && seconds <= MAX_RATE_LIMIT_WAIT_SECONDS) {
          await new Promise(resolve => setTimeout(resolve, seconds * 1000 + 300));
          response = await call();
        }
      }
      if (!response.ok) throw new Error('AI provider HTTP error');
      const json: unknown = await response.json();
      const content = (json as { choices?: Array<{ message?: { content?: unknown } }> })?.choices?.[0]?.message?.content;
      if (typeof content !== 'string' || content.length > 14000) throw new Error('Malformed provider response');
      return content;
    } finally { clearTimeout(timeout); }
  }
}


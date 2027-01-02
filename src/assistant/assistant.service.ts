/** Grounded assistant: source-aware retrieval with optional model synthesis. */
import { Injectable, Logger, ServiceUnavailableException } from '@nestjs/common';
import { SearchService } from '../search/search.service';
import { catalogEvidence } from './assistant.catalog';
import {
  AssistantEvidence, answerResponseFormat, createSystemPrompt, enforceSafetyFloor, evidenceFromSearch,
  modelFoundNoSupport, parseModelAnswer, answerDepth, answerTokenLimit, redactSecrets, retrievalFallback, selectModelEvidence, validateQuestion,
} from './assistant.logic';
import { ConversationTurn, fakeAppScamGuidance, policeImpersonationGuidance, citizenEmergencyFirstAid, evidenceMatchesQuestion, filterMixedQuestion, financialEmergencyFirstAid, otpFirstAid, readRecentQuestions, readRecentTurns, resolveFollowUpQuestion, routeScope, scopeReply, scamClarification, shouldClarifyScam, isVagueQuestion, gdsEvidenceFits, gdsTrustRejectionReason, gdsTrustedEvidence, gdsSafeGuidance, gdsUnsupportedClaim, pruneUnsupportedNumbers } from './assistant.triage';
import { answerType, buildGuide } from './answer-structure';
import { detectFocus, focusExcerpt, shapeLookup, trimAnswer } from './question-focus';
import { detectScamScenario, scamAnswer, scamGuide } from './scam-playbook';
import { moneyLostReply } from './money-lost';
import { ConversationStoreService } from './conversation-store.service';
import { classifyIntent, isConfidentDomain, rescueUnclearQuestion } from './intent-classifier';

interface RetrievalTraceRejected {
  versionId?: number;
  businessCode: string;
  domain: string;
  reason: string;
}

interface RetrievalTraceRecord {
  id: number;
  recordedAt: string;
  mode: 'PUBLISHED_ONLY' | 'STAFF_DRAFT_PREVIEW';
  requestKind: string;
  durationMs: number;
  detectedDomain: string;
  detectedIntent: string;
  questionRedacted: string;
  contextualQuestionRedacted: string;
  retrievedCandidates: Array<{ versionId?: number; businessCode: string; domain: string; score?: number; rank?: number }>;
  selectedEvidence: Array<{ id: string; businessCode: string; domain: string; reviewLabel?: string }>;
  rejectedCandidates: RetrievalTraceRejected[];
  modelStatus: string;
  errorType: string | null;
}

const MAX_RETRIEVAL_LOGS = 200;
const RETRIEVAL_LOGS: RetrievalTraceRecord[] = [];
let RETRIEVAL_LOG_SEQ = 1;

const DIRECT_SCENARIOS = ['TONG_TIEN', 'MANG_XA_HOI', 'VIEC_LAM_DAU_TU'];
/** Người dân đang đính chính ("tôi có nói gì đâu") thì không áp hướng dẫn soạn sẵn. */
const DENIAL_FIRST = (question: string, recent: string[]) => shouldClarifyScam(question, recent) === 'correction';

/** Tài liệu chính giữ đoạn dài, tài liệu phụ ngắn hơn để vừa hạn mức token mỗi phút. */
const SECONDARY_EXCERPT_CHARS = 1500;

/** Chờ tối đa bấy nhiêu giây khi nhà cung cấp AI báo hết hạn mức phút; lâu hơn thì hiện kết quả tra cứu. */
const MAX_RATE_LIMIT_WAIT_SECONDS = 20;

@Injectable()
export class AssistantService {
  private readonly logger = new Logger(AssistantService.name);
  constructor(
    private readonly search: SearchService,
    private readonly conversationStore?: ConversationStoreService,
  ) {}

  getRecentRetrievalLogs(limit = 50): { count: number; items: RetrievalTraceRecord[] } {
    const safeLimit = Math.min(Math.max(1, Number(limit) || 50), MAX_RETRIEVAL_LOGS);
    const items = RETRIEVAL_LOGS.slice(-safeLimit).reverse();
    return { count: items.length, items };
  }

  private recordTrace(trace: Omit<RetrievalTraceRecord, 'id' | 'recordedAt' | 'questionRedacted' | 'contextualQuestionRedacted'> & { question: string; contextualQuestion: string }) {
    const rec: RetrievalTraceRecord = {
      id: RETRIEVAL_LOG_SEQ++,
      recordedAt: new Date().toISOString(),
      mode: trace.mode,
      requestKind: trace.requestKind,
      durationMs: Math.max(0, Math.round(trace.durationMs)),
      detectedDomain: trace.detectedDomain,
      detectedIntent: trace.detectedIntent,
      questionRedacted: redactSecrets(trace.question).slice(0, 240),
      contextualQuestionRedacted: redactSecrets(trace.contextualQuestion).slice(0, 240),
      retrievedCandidates: trace.retrievedCandidates.slice(0, 12),
      selectedEvidence: trace.selectedEvidence.slice(0, 6),
      rejectedCandidates: trace.rejectedCandidates.slice(0, 20),
      modelStatus: trace.modelStatus,
      errorType: trace.errorType ? String(trace.errorType).slice(0, 80) : null,
    };
    RETRIEVAL_LOGS.push(rec);
    if (RETRIEVAL_LOGS.length > MAX_RETRIEVAL_LOGS) {
      RETRIEVAL_LOGS.splice(0, RETRIEVAL_LOGS.length - MAX_RETRIEVAL_LOGS);
    }
    if (process.env.AI_DEBUG_FORMAT === '1') {
      this.logger.log('RETRIEVAL_TRACE ' + JSON.stringify(rec));
    }
  }

  async listUserHistory(userId: number, conversationId?: number | null) {
    if (!this.conversationStore) return { conversationId: null, conversations: [], messages: [] };
    return this.conversationStore.listUserHistory(userId, conversationId);
  }

  async deleteConversation(conversationId: unknown, clientToken: unknown, userId?: number | null): Promise<{ ok: true }> {
    if (!this.conversationStore) return { ok: true };
    return this.conversationStore.deleteConversation(conversationId, clientToken, userId);
  }

  async ask(body: Record<string, unknown>, staff: boolean, userId?: number | null) {
    const startedAt = Date.now();
    const { response, trace } = await this.askCore(body, staff);
    let finalResult: Record<string, unknown> = response;
    if (body.saveConversation === true && body.consentGiven === true && this.conversationStore) {
      try {
        const answerSummary =
          response && typeof response.answer === 'object' && response.answer && 'summary' in response.answer
            ? String((response.answer as { summary?: unknown }).summary ?? '')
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
          finalResult = { ...response, conversation: saved };
        }
      } catch (err) {
        this.logger.warn(`Không lưu được hội thoại ẩn danh: ${(err as Error).message}`);
      }
    }
    if (trace) {
      this.recordTrace({
        ...trace,
        durationMs: Date.now() - startedAt,
      });
    }
    return finalResult;
  }

  private async askCore(body: Record<string, unknown>, staff: boolean) {
    const mode: 'PUBLISHED_ONLY' | 'STAFF_DRAFT_PREVIEW' = staff ? 'STAFF_DRAFT_PREVIEW' : 'PUBLISHED_ONLY';
    const question = validateQuestion(body.question);
    const domain = body.domain === undefined ? 'ALL' : body.domain;
    if (!['ALL', 'LEGAL', 'ADMIN', 'SCAM'].includes(String(domain)))
      throw new Error('Lĩnh vực không hợp lệ.');
    const safeQuestion = redactSecrets(question);
    const recent = readRecentQuestions(body.history).map(redactSecrets);
    const recentTurns: ConversationTurn[] = readRecentTurns(body.turns, body.history).map(t => ({
      role: t.role,
      text: redactSecrets(t.text),
    }));
    const simpleTrace = (requestKind: 'SAFETY_GUIDANCE' | 'OUT_OF_SCOPE' | 'NEEDS_CLARIFICATION', detectedIntent: string) => ({
      mode, requestKind, detectedDomain: String(domain), detectedIntent,
      question: safeQuestion, contextualQuestion: safeQuestion,
      retrievedCandidates: [], selectedEvidence: [], rejectedCandidates: [],
      modelStatus: 'skipped' as const, errorType: null,
    });
    // Phân hệ lừa đảo: nhận diện tình huống để kèm hướng dẫn đủ bước, bằng chứng, nơi liên hệ.
    const scenario = detectScamScenario(safeQuestion, recent);
    const withGuide = scenario ? { guide: scamGuide(scenario, safeQuestion) } : {};
    const citizenEmergency = citizenEmergencyFirstAid(safeQuestion);
    if (citizenEmergency) return {
      response: {
        mode: staff ? 'STAFF_DRAFT_PREVIEW' : 'PUBLISHED_ONLY', status: 'SAFETY_GUIDANCE',
        modelActive: false, intent: 'SAFETY', urgentSafety: true,
        missingInformation: [], evidence: [], links: [], answer: citizenEmergency, ...withGuide,
        disclaimer: 'Hướng dẫn an toàn ban đầu, không thay thế cơ quan cứu hộ hoặc nhân viên y tế.',
      },
      trace: simpleTrace('SAFETY_GUIDANCE', 'SAFETY'),
    };
    const ruleScope = routeScope(safeQuestion, recent);
    // Luật không nhận ra chủ đề: hỏi mô hình trước khi bắt người dân nói lại.
    const rescued = ruleScope === 'CLARIFY_SCOPE' ? rescueUnclearQuestion(safeQuestion) : null;
    const scope = !rescued ? ruleScope : rescued === 'OUT_OF_SCOPE' ? 'OUT_OF_SCOPE' : 'IN_SCOPE';
    // Never depend on SQL Server or a live LLM to provide time-critical OTP first aid.
    const moneyLost = moneyLostReply(safeQuestion, recent);
    const otpSafety = moneyLost?.first ? null : financialEmergencyFirstAid(safeQuestion, recent) || otpFirstAid(safeQuestion, recent);
    // Đã mất tiền mà chưa luồng sơ cứu nào ở trên nhận: trả lời đủ bước ngay, không hỏi lại trước.
    if (moneyLost && !otpSafety) return {
      response: {
        mode: staff ? 'STAFF_DRAFT_PREVIEW' : 'PUBLISHED_ONLY', status: 'SAFETY_GUIDANCE',
        modelActive: false, intent: 'SAFETY', urgentSafety: true,
        missingInformation: moneyLost.answer.conditions, evidence: [], links: [], answer: moneyLost.answer, guide: moneyLost.guide,
        disclaimer: 'Hướng dẫn bảo vệ tài khoản ban đầu; không phải kết luận rằng cá nhân hoặc tổ chức đã lừa đảo.',
      },
      trace: simpleTrace('SAFETY_GUIDANCE', 'SAFETY'),
    };
    if (otpSafety) return {
      response: {
        mode: staff ? 'STAFF_DRAFT_PREVIEW' : 'PUBLISHED_ONLY', status: 'SAFETY_GUIDANCE',
        modelActive: false, intent: 'SAFETY', urgentSafety: true,
        missingInformation: otpSafety.conditions, evidence: [], links: [], answer: otpSafety, ...withGuide,
        disclaimer: 'Hướng dẫn bảo vệ tài khoản ban đầu; không phải kết luận rằng cá nhân hoặc tổ chức đã lừa đảo.',
      },
      trace: simpleTrace('SAFETY_GUIDANCE', 'SAFETY'),
    };
    const fakeApp = fakeAppScamGuidance(safeQuestion);
    if (fakeApp) return {
      response: {
        mode: staff ? 'STAFF_DRAFT_PREVIEW' : 'PUBLISHED_ONLY', status: 'SAFETY_GUIDANCE',
        modelActive: false, intent: 'SAFETY', urgentSafety: true,
        missingInformation: fakeApp.conditions, evidence: [], links: [], answer: fakeApp, ...withGuide,
        disclaimer: 'Hướng dẫn tự bảo vệ ban đầu; không phải kết luận rằng cá nhân hoặc tổ chức cụ thể đã lừa đảo.',
      },
      trace: simpleTrace('SAFETY_GUIDANCE', 'SAFETY'),
    };
    const police = policeImpersonationGuidance(safeQuestion);
    if (police) return {
      response: {
        mode: staff ? 'STAFF_DRAFT_PREVIEW' : 'PUBLISHED_ONLY', status: 'SAFETY_GUIDANCE',
        modelActive: false, intent: 'SAFETY', urgentSafety: true,
        missingInformation: police.conditions, evidence: [], links: [], answer: police, ...withGuide,
        disclaimer: 'Hướng dẫn tự bảo vệ ban đầu; không phải kết luận rằng cá nhân hoặc tổ chức cụ thể đã lừa đảo.',
      },
      trace: simpleTrace('SAFETY_GUIDANCE', 'SAFETY'),
    };
    // Tình huống chưa có luồng sơ cứu riêng ở trên. Câu chung chung ("bị lừa 2 triệu") vẫn đi luồng hỏi lại bên dưới.
    if (scenario && DIRECT_SCENARIOS.includes(scenario) && !DENIAL_FIRST(safeQuestion, recent) && routeScope(safeQuestion, recent) !== 'OUT_OF_SCOPE') {
      const playbook = scamAnswer(scenario);
      return {
        response: {
          mode: staff ? 'STAFF_DRAFT_PREVIEW' : 'PUBLISHED_ONLY', status: 'SAFETY_GUIDANCE',
          modelActive: false, intent: 'SAFETY', urgentSafety: true,
          missingInformation: playbook.conditions, evidence: [], links: [], answer: playbook, ...withGuide,
          disclaimer: 'Hướng dẫn tự bảo vệ ban đầu; không phải kết luận rằng cá nhân hoặc tổ chức cụ thể đã lừa đảo.',
        },
        trace: simpleTrace('SAFETY_GUIDANCE', 'SAFETY'),
      };
    }
    if (scope !== 'IN_SCOPE') return {
      response: {
        mode: staff ? 'STAFF_DRAFT_PREVIEW' : 'PUBLISHED_ONLY',
        status: scope === 'OUT_OF_SCOPE' ? 'OUT_OF_SCOPE' : 'NEEDS_CLARIFICATION',
        modelActive: false, intent: 'GENERAL', urgentSafety: false,
        missingInformation: [], evidence: [], links: [], answer: scopeReply(scope),
        disclaimer: 'Trợ lý chỉ hỗ trợ pháp luật, quyền lợi, thủ tục hành chính và phòng tránh lừa đảo.',
      },
      trace: simpleTrace(scope === 'OUT_OF_SCOPE' ? 'OUT_OF_SCOPE' : 'NEEDS_CLARIFICATION', 'GENERAL'),
    };
    if (!recent.length && isVagueQuestion(safeQuestion)) return {
      response: {
        mode: staff ? 'STAFF_DRAFT_PREVIEW' : 'PUBLISHED_ONLY', status: 'NEEDS_CLARIFICATION',
        modelActive: false, intent: 'GENERAL', urgentSafety: false,
        missingInformation: [], evidence: [], links: [], answer: scopeReply('CLARIFY_SCOPE'),
        disclaimer: 'Trợ lý chỉ hỗ trợ pháp luật, quyền lợi, thủ tục hành chính và phòng tránh lừa đảo.',
      },
      trace: simpleTrace('NEEDS_CLARIFICATION', 'GENERAL'),
    };
    const mixed = filterMixedQuestion(safeQuestion);
    const activeQuestion = mixed.hadFilteredPart ? mixed.sanitizedQuestion : safeQuestion;
    const contextualQuestion = resolveFollowUpQuestion(activeQuestion, recent);
    const clarification = shouldClarifyScam(activeQuestion, recent) || (rescued === 'SCAM' ? 'details' : null);
    if (clarification) {
      return {
        response: {
          mode: staff ? 'STAFF_DRAFT_PREVIEW' : 'PUBLISHED_ONLY',
          status: 'NEEDS_CLARIFICATION', modelActive: false, intent: 'SAFETY',
          urgentSafety: true, missingInformation: [], evidence: [], links: [],
          answer: scamClarification(activeQuestion, clarification, staff), ...(clarification === 'correction' ? {} : withGuide),
          disclaimer: 'Đây là hướng dẫn xử lý ban đầu; không suy đoán thủ đoạn hay kết luận pháp lý.',
        },
        trace: simpleTrace('NEEDS_CLARIFICATION', 'SAFETY'),
      };
    }
    const trainedIntent = classifyIntent(contextualQuestion);
    const result = await this.search.search({ q: contextualQuestion, domain, limit: '8' }, staff);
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
    const rejectedCandidates: RetrievalTraceRejected[] = [];
    const retrievedCandidates = all.slice(0, 12).map((item, idx) => ({
      versionId: Number((item as { versionId?: unknown }).versionId || 0) || undefined,
      businessCode: String((item as { businessCode?: unknown }).businessCode ?? ''),
      domain: String((item as { domain?: unknown }).domain ?? ''),
      score: Number((item as { score?: unknown }).score ?? 0),
      rank: idx + 1,
    }));
    const rawSqlEvidence = evidenceFromSearch(result, excerpts, staff);
    const sqlEvidence = rawSqlEvidence
      .filter(e => {
        if (!evidenceMatchesQuestion(contextualQuestion, e)) {
          rejectedCandidates.push({ businessCode: e.businessCode, domain: e.domain, reason: 'evidenceMatchesQuestion_mismatch' });
          return false;
        }
        return true;
      })
      // Câu do mô hình cứu không có từ khóa chủ đề, nên tài liệu phải khớp từ khóa chặt như nguồn tham khảo ngoài.
      .filter(e => {
        if (rescued && !evidenceMatchesQuestion(contextualQuestion, { ...e, sourceStatus: 'reference_not_verified_in_sql' })) {
          rejectedCandidates.push({ businessCode: e.businessCode, domain: e.domain, reason: 'rescued_strict_mismatch' });
          return false;
        }
        return true;
      })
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
    const fitting = [...sqlEvidence, ...referenceEvidence].filter(e => {
      if (!gdsEvidenceFits(contextualQuestion, e)) {
        rejectedCandidates.push({ businessCode: e.businessCode, domain: e.domain, reason: 'gdsEvidenceFits_mismatch' });
        return false;
      }
      return true;
    });
    // Câu hỏi an toàn đã có cảnh báo đúng chủ đề thì không kèm thủ tục, văn bản chỉ trùng vài chữ (ví dụ "đóng phí").
    const evidence = result.intent === 'SAFETY' && fitting.some(e => e.domain === 'SCAM')
      ? fitting.filter(e => e.domain === 'SCAM')
      : fitting;
    // Người dân hỏi phần nào (giấy tờ, lệ phí...). Xét câu hiện tại, không lấy chủ đề của câu trước.
    const focus = detectFocus(activeQuestion);
    const narrow = focus.size > 0 && evidence.length > 0 && !result.urgentSafety && !scenario;
    // Hỏi một phần cụ thể thì trả lời theo tài liệu có tên sát câu hỏi nhất, chỉ dẫn nguồn đó.
    const ranked = narrow ? selectModelEvidence(contextualQuestion, evidence) : evidence;
    const lookup = retrievalFallback(contextualQuestion, ranked, staff);
    const fallback = narrow
      ? { ...shapeLookup(lookup, focus, ranked[0].excerpt, ranked[0].title), citationIds: [ranked[0].id] } : lookup;
    const guideFor = (items: AssistantEvidence[], citedIds: string[] = []) => {
      const main = items.find(e => citedIds.includes(e.id)) ?? items[0];
      // Tình huống lừa đảo đã có hướng dẫn của phân hệ (nằm sẵn trong base).
      if (scenario) return {};
      // Liên kết ngoài chưa xác minh không được dựng thành hướng dẫn.
      if (!main || main.sourceStatus === 'reference_not_verified_in_sql') return {};
      const guide = buildGuide(contextualQuestion, main, amendByCode.get(main.businessCode));
      return guide ? { guide } : {};
    };
    const resolvedIntent = result.intent === 'GENERAL' && trainedIntent && isConfidentDomain(trainedIntent)
      ? trainedIntent.intent
      : result.intent;
    const base = {
      ...withGuide,
      mode: staff ? 'STAFF_DRAFT_PREVIEW' : 'PUBLISHED_ONLY', retrieval: result.retrieval,
      intent: resolvedIntent,
      intentModel: trainedIntent ? { label: trainedIntent.label, confidence: trainedIntent.confidence, version: trainedIntent.modelVersion } : undefined,
      urgentSafety: result.urgentSafety, missingInformation: result.missingInformation,
      evidence: evidence.map(({ excerpt, ...rest }) => rest), links: result.links.slice(0, 12),
      disclaimer: staff
        ? 'CHỈ DÙNG NỘI BỘ: bản nháp và nguồn chưa xác minh; không phải tư vấn pháp lý hoặc kết luận chính thức.'
        : 'Trợ lý thông tin không thay thế cơ quan có thẩm quyền. Tài liệu SQL đã duyệt và liên kết tham khảo bên ngoài có trạng thái khác nhau; liên kết ngoài chưa được xác minh theo quy trình SQL.',
    };
    const makeTrace = (
      requestKind: 'RETRIEVAL_ONLY' | 'AI_GENERATED' | 'PROVIDER_UNAVAILABLE',
      selected: AssistantEvidence[],
      modelStatus: 'skipped' | 'succeeded' | 'retry_succeeded' | 'invalid_json' | 'no_support' | 'provider_error',
      errorType: string | null = null,
    ) => ({
      mode, requestKind, detectedDomain: String(domain), detectedIntent: resolvedIntent,
      question: safeQuestion, contextualQuestion,
      retrievedCandidates,
      selectedEvidence: selected.map(e => ({ id: e.id, businessCode: e.businessCode, domain: e.domain, reviewLabel: e.reviewLabel })),
      rejectedCandidates,
      modelStatus,
      errorType,
    });
    // GDS_FULLFIX_20261027: public legal information must not rely on unverified model memory.
    // Set AI_ALLOW_UNVERIFIED_GENERAL=1 ONLY for explicitly opted-in development experiments.
    const gdsVerified = evidence.filter(e => {
      const reason = gdsTrustRejectionReason(e);
      if (reason) {
        rejectedCandidates.push({ businessCode: e.businessCode, domain: e.domain, reason });
        return false;
      }
      return true;
    });
    if (!staff && gdsVerified.length === 0 && process.env.AI_ALLOW_UNVERIFIED_GENERAL !== '1') {
      const focused = gdsSafeGuidance(contextualQuestion);
      const guardedAnswer = focused || fallback;
      return {
        response: { ...base, evidence: [], links: [], status: 'RETRIEVAL_ONLY', modelActive: false,
          answer: { ...guardedAnswer, citationIds: [] },
          notice: 'Thiếu căn cứ: chưa có đoạn nguồn SQL đã công bố và được xác minh cho câu hỏi; hiển thị hướng dẫn an toàn, không khẳng định quy định.' },
        trace: makeTrace('RETRIEVAL_ONLY', [], 'skipped'),
      };
    }
    // GDS_QUICKFIX_20261027: reference-only evidence cannot support freeform official legal guidance.
    // Return the grounded fallback *before* calling slow Ollama (the old guard below remains defensive).
    if (evidence.length && evidence.every(e => e.sourceStatus === 'reference_not_verified_in_sql')) {
      return {
        response: { ...base, status: 'RETRIEVAL_ONLY', answer: fallback, modelActive: false,
          notice: 'Đã tìm thấy liên kết tham khảo liên quan nhưng chưa kiểm duyệt trong SQL; vui lòng kiểm tra tại nguồn.' },
        trace: makeTrace('RETRIEVAL_ONLY', evidence, 'skipped'),
      };
    }
    // Lack of published evidence is NOT a reason to suppress the real model.
    // The model may offer non-authoritative general guidance but no legal specifics or fake citations.
    // Local Ollama needs no paid API key; the token 'ollama' is ignored by localhost.
    const local = process.env.AI_PROVIDER?.trim().toLowerCase() === 'ollama';
    const key = local ? 'ollama' : process.env.AI_API_KEY?.trim();
    const model = process.env.AI_MODEL?.trim();
    const draftsEnabled = process.env.AI_ALLOW_STAFF_DRAFTS === 'true';
    if (!key || !model || (staff && !draftsEnabled)) {
      return {
        response: { ...base, ...guideFor(ranked), status: 'RETRIEVAL_ONLY', answer: fallback, modelActive: false,
          notice: staff && !draftsEnabled ? 'AI chưa được phép sử dụng bản nháp; bật AI_ALLOW_STAFF_DRAFTS chỉ khi thử nghiệm nội bộ.'
            : 'Chưa cấu hình mô hình AI. Hãy chạy tools/ai/start-gds.ps1; hiện chỉ tra cứu dữ liệu.' },
        trace: makeTrace('RETRIEVAL_ONLY', gdsVerified, 'skipped', 'not_configured'),
      };
    }
    // AI chỉ nhận vài tài liệu sát nhất. Người dân: chỉ lấy tài liệu đã đủ điều kiện làm căn cứ, nếu có.
    const usedEvidence = selectModelEvidence(contextualQuestion, !staff && gdsVerified.length ? gdsVerified : evidence);
    try {
      const raw = await this.generate(safeQuestion, recent, recentTurns, usedEvidence, staff, key, model);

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
    recentTurns,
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
        return {
          response: { ...base, evidence: [], links: [], status: 'RETRIEVAL_ONLY', modelActive: false,
            answer: { ...guided, citationIds: [] },
            notice: 'Kho dữ liệu chưa có tài liệu đã kiểm duyệt trả lời đúng câu hỏi này; hiển thị hướng dẫn an toàn, không khẳng định quy định.' },
          trace: makeTrace('RETRIEVAL_ONLY', [], 'no_support'),
        };
      }
      // Nếu AI vẫn không tạo được câu trả lời có dẫn chứng hợp lệ,
      // chỉ hiển thị tài liệu tham khảo, không tự suy đoán.
      if (!parsedBase && evidence.length) {
        return {
          response: {
            ...base,
            ...guideFor(usedEvidence),
            status: 'RETRIEVAL_ONLY',
            answer: fallback,
            modelActive: false,
            notice:
              'AI chưa tạo được câu trả lời có dẫn chứng hợp lệ. ' +
              'Hệ thống hiển thị tài liệu tham khảo thay vì tự suy đoán.'
          },
          trace: makeTrace('RETRIEVAL_ONLY', usedEvidence, 'invalid_json'),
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
          response: {
            ...base,
            status: 'RETRIEVAL_ONLY',
            answer: fallback,
            modelActive: false,
            notice:
              'Hệ thống đã tìm thấy tài liệu tham khảo và mã thủ tục liên quan. ' +
              'Nội dung nguồn chưa được kiểm duyệt trong SQL nên chưa thể ' +
              'xác nhận các bước thực hiện, điều kiện hoặc thời hạn cụ thể.'
          },
          trace: makeTrace('RETRIEVAL_ONLY', usedEvidence, 'skipped'),
        };
      }
      const parsed = parsedBase ? enforceSafetyFloor(safeQuestion, parsedBase) : null;
      if (!parsed) return {
        response: { ...base, ...guideFor(usedEvidence), status: 'PROVIDER_UNAVAILABLE', answer: fallback, modelActive: false,
          notice: 'Mô hình không trả về JSON hợp lệ hoặc không dẫn nguồn phù hợp; đang hiển thị kết quả tra cứu dự phòng.' },
        trace: makeTrace('PROVIDER_UNAVAILABLE', usedEvidence, 'invalid_json'),
      };
      if (!staff && gdsUnsupportedClaim(safeQuestion, parsed, usedEvidence)) {
        return {
          response: { ...base, ...guideFor(usedEvidence), status: 'RETRIEVAL_ONLY', answer: fallback, modelActive: false,
            notice: 'Chi tiet dinh luong trong cau tra loi AI chua duoc chung minh boi tai lieu; su dung ket qua tra cuu.' },
          trace: makeTrace('RETRIEVAL_ONLY', usedEvidence, 'invalid_json', 'unsupported_numeric_claim'),
        };
      }
      const checked = staff ? parsed : pruneUnsupportedNumbers(safeQuestion, parsed, usedEvidence);
      // Câu an toàn giữ nguyên mọi bước; câu thường chỉ giữ phần được hỏi.
      const shown = result.urgentSafety || scenario ? checked : trimAnswer(checked, focus);
      return {
        response: { ...base, ...guideFor(usedEvidence, shown.citationIds), status: 'AI_GENERATED', answer: shown, modelActive: true,
          evidence: usedEvidence.map(({ excerpt, ...rest }) => rest), links: usedEvidence.length ? base.links : [],
          notice: usedEvidence.length
            ? (usedEvidence.some(e => e.sourceStatus === 'reference_not_verified_in_sql')
              ? 'AI tổng hợp từ tài liệu liên quan. Liên kết tham khảo bên ngoài chưa qua quy trình xác minh/công bố SQL; cần kiểm tra hiệu lực và nội dung tại nguồn.'
              : 'AI tổng hợp từ tài liệu đã công bố trong kho; nội dung có thể chưa đầy đủ, cần đối chiếu tại nguồn.')
            : 'AI trả lời hướng dẫn chung; kho dữ liệu hiện chưa có nguồn đã kiểm chứng cho câu hỏi này.' },
        trace: makeTrace('AI_GENERATED', usedEvidence, retryRaw !== null ? 'retry_succeeded' : 'succeeded'),
      };
    } catch (error: unknown) {
      const reason = error instanceof Error ? error.name : 'UnknownError';
      this.logger.warn('Provider unavailable (' + reason + '); fallback to retrieval-only answer.');
      return {
        response: { ...base, ...guideFor(usedEvidence), status: 'PROVIDER_UNAVAILABLE', answer: fallback, modelActive: false,
          notice: 'Dịch vụ AI hiện không phản hồi; hệ thống vẫn hiển thị thông tin tìm được và không tự tạo kết luận.' },
        trace: makeTrace('PROVIDER_UNAVAILABLE', usedEvidence, 'provider_error', reason),
      };
    }
  }

  private async generate(question: string, history: string[], turns: ConversationTurn[], evidence: AssistantEvidence[], staff: boolean, key: string, model: string): Promise<string> {
    const base = process.env.AI_BASE_URL?.trim() ||
      (process.env.AI_PROVIDER?.toLowerCase() === 'ollama' ? 'http://127.0.0.1:11434/v1' : 'https://api.openai.com/v1');
    const url = new URL(base.replace(/\/+$/, '') + '/chat/completions');
    if (url.protocol !== 'https:' && !(url.protocol === 'http:' && ['127.0.0.1', 'localhost', '::1'].includes(url.hostname)))
      throw new ServiceUnavailableException('AI_BASE_URL không hợp lệ.');
    // Chỉ gửi mã thủ tục thật (ví dụ 1.014748). Mã nội bộ GDS-... từng bị AI chép ra như mã thủ tục nhà nước.
    // Chỉ gửi phần của tài liệu liên quan tới điều được hỏi; câu an toàn gửi đủ.
    const focus = detectScamScenario(question) ? new Set<never>() : detectFocus(question);
    const context = evidence.map((e, index) => ({ id: e.id, domain: e.domain,
      ...(/^\d+(?:\.\d+)+$/.test(e.businessCode) ? { businessCode: e.businessCode } : {}), title: e.title,
      summary: e.summary, excerpt: focusExcerpt(e.excerpt, focus).slice(0, index ? SECONDARY_EXCERPT_CHARS : e.excerpt.length), sourceTitle: e.sourceTitle, sourceUrl: e.sourceUrl,
      sourceStatus: e.sourceStatus, editorialStatus: e.editorialStatus }));
    // Tối đa 2 lượt trả lời trợ lý gần nhất + tối đa 6 lượt câu hỏi, đánh dấu rõ KHÔNG phải căn cứ pháp lý.
    const assistantCount = { n: 0 };
    const compactTurns = [...turns].reverse().filter(t => {
      if (t.role === 'assistant') {
        if (assistantCount.n >= 2) return false;
        assistantCount.n += 1;
      }
      return true;
    }).reverse().slice(-8);
    const payload = { model, messages: [
      { role: 'system', content: createSystemPrompt(staff) },
      { role: 'user', content: JSON.stringify({
        question,
        recentUserMessages: history.slice(-10),
        recentConversation: {
          isEvidence: false,
          note: 'Chỉ dùng để hiểu ngữ cảnh câu hỏi nối tiếp; KHÔNG phải căn cứ pháp lý.',
          turns: compactTurns,
        },
        mode: staff ? 'DRAFT_INTERNAL' : 'PUBLISHED_ONLY',
        answerType: answerType(question, evidence[0]?.domain),
        depth: answerDepth(question),
        focus: [...focus],
        evidence: context,
      }) },
    ], temperature: 0.1, max_tokens: Math.min(answerTokenLimit(base, process.env.AI_MAX_TOKENS), answerDepth(question) === 'ngan' ? 600 : 4000), response_format: answerResponseFormat(base, model) };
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
      if (!response.ok) {
        // Ghi mã lỗi (429 hết hạn mức, 413 câu gửi quá dài...) để đọc được trong nhật ký; không ghi nội dung.
        this.logger.warn('AI provider HTTP ' + response.status);
        throw new Error('AI provider HTTP error');
      }
      const json: unknown = await response.json();
      const content = (json as { choices?: Array<{ message?: { content?: unknown } }> })?.choices?.[0]?.message?.content;
      if (typeof content !== 'string' || content.length > 14000) throw new Error('Malformed provider response');
      return content;
    } finally { clearTimeout(timeout); }
  }
}


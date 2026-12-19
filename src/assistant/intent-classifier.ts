import * as fs from 'fs';
import * as path from 'path';

export type TrainedIntentLabel = 'LEGAL' | 'ADMIN' | 'SCAM' | 'CLARIFY' | 'OUT_OF_SCOPE';
export type SearchIntentType = 'BENEFIT' | 'PROCEDURE' | 'SAFETY' | 'GENERAL';

export interface IntentModelArtifact {
  version: string;
  labels: TrainedIntentLabel[];
  /** v0.2: chia trọng số theo căn bậc hai số đặc trưng để độ tin cậy không phụ thuộc độ dài câu. */
  normalize?: boolean;
  logPrior: Record<TrainedIntentLabel, number>;
  unkLogLik: Record<TrainedIntentLabel, number>;
  logLik: Record<TrainedIntentLabel, Record<string, number>>;
}

export interface IntentPrediction {
  label: TrainedIntentLabel;
  confidence: number;
  domain: TrainedIntentLabel;
  intent: SearchIntentType;
  probs: Record<TrainedIntentLabel, number>;
  modelVersion: string;
}

let cachedModel: IntentModelArtifact | null | undefined;

function foldText(text: string): string {
  return String(text || '')
    .toLowerCase()
    .replace(/đ/g, 'd')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function extractFeatures(text: string): string[] {
  const folded = foldText(text);
  if (!folded) return [];
  const words = folded.split(' ').filter(Boolean);
  const feats: string[] = [];

  for (let i = 0; i < words.length; i++) {
    feats.push('w:' + words[i]);
    if (i + 1 < words.length) {
      feats.push('b:' + words[i] + '_' + words[i + 1]);
    }
    if (i + 2 < words.length) {
      feats.push('t:' + words[i] + '_' + words[i + 1] + '_' + words[i + 2]);
    }
  }

  const padded = ` ${folded} `;
  for (let n = 4; n <= 5; n++) {
    for (let i = 0; i <= padded.length - n; i++) {
      const gram = padded.slice(i, i + n);
      if (gram.trim().length >= 3) {
        feats.push('c:' + gram);
      }
    }
  }
  return feats;
}

function loadModel(): IntentModelArtifact | null {
  if (cachedModel !== undefined) return cachedModel;
  const candidates = [
    path.resolve(process.cwd(), 'data/training/intent-model.json'),
  ];
  if (typeof __dirname !== 'undefined') {
    candidates.push(path.resolve(__dirname, '../../data/training/intent-model.json'));
  }
  for (const candidate of candidates) {
    try {
      if (fs.existsSync(candidate)) {
        const parsed = JSON.parse(fs.readFileSync(candidate, 'utf8')) as IntentModelArtifact;
        if (parsed && Array.isArray(parsed.labels) && parsed.logLik && parsed.logPrior) {
          cachedModel = parsed;
          return cachedModel;
        }
      }
    } catch {
      // Ignore malformed or unreadable model file and fall back cleanly.
    }
  }
  cachedModel = null;
  return null;
}

export function mapLabelToSearchIntent(label: TrainedIntentLabel): SearchIntentType {
  if (label === 'SCAM') return 'SAFETY';
  if (label === 'ADMIN') return 'PROCEDURE';
  if (label === 'LEGAL') return 'BENEFIT';
  return 'GENERAL';
}

/** Ngưỡng chọn bằng kiểm định chéo trên dữ liệu huấn luyện, không phải trên bộ kiểm tra độc lập. */
const MIN_CONFIDENCE_IN_SCOPE = 0.5;
/** Bỏ sót nạn nhân lừa đảo nguy hiểm hơn cảnh báo thừa, nên ngưỡng thấp hơn. */
const MIN_CONFIDENCE_SCAM = 0.4;
const MIN_CONFIDENCE_OUT_OF_SCOPE = 0.6;

/**
 * Chỉ gọi khi luật định tuyến không nhận ra chủ đề và sắp hỏi lại người dân.
 * Trả về nhãn đủ tin cậy, hoặc null để giữ nguyên việc hỏi lại.
 */
export function rescueUnclearQuestion(question: string): TrainedIntentLabel | null {
  const words = foldText(question).split(' ').filter(Boolean).length;
  if (words < 4) return null;
  const p = classifyIntent(question);
  if (!p || p.label === 'CLARIFY') return null;
  if (p.label === 'OUT_OF_SCOPE') return p.confidence >= MIN_CONFIDENCE_OUT_OF_SCOPE ? p.label : null;
  return words >= 5 && isConfidentDomain(p) ? p.label : null;
}

export function isConfidentDomain(p: IntentPrediction): boolean {
  if (p.intent === 'GENERAL') return false;
  return p.confidence >= (p.label === 'SCAM' ? MIN_CONFIDENCE_SCAM : MIN_CONFIDENCE_IN_SCOPE);
}

export function classifyIntent(question: string): IntentPrediction | null {
  const model = loadModel();
  if (!model) return null;
  const feats = extractFeatures(question);
  if (!feats.length) return null;

  const scores = {} as Record<TrainedIntentLabel, number>;
  let maxScore = -Infinity;
  const scale = model.normalize ? 1 / Math.sqrt(feats.length) : 1;
  for (const label of model.labels) {
    let score = model.logPrior[label];
    const table = model.logLik[label] || {};
    const unk = model.unkLogLik[label];
    for (const f of feats) {
      const v = table[f];
      score += (v !== undefined ? v : unk) * scale;
    }
    scores[label] = score;
    if (score > maxScore) maxScore = score;
  }

  let sumExp = 0;
  const probs = {} as Record<TrainedIntentLabel, number>;
  for (const label of model.labels) {
    const e = Math.exp(scores[label] - maxScore);
    probs[label] = e;
    sumExp += e;
  }

  let bestLabel: TrainedIntentLabel = model.labels[0];
  let bestProb = -1;
  for (const label of model.labels) {
    probs[label] /= sumExp;
    if (probs[label] > bestProb) {
      bestProb = probs[label];
      bestLabel = label;
    }
  }

  return {
    label: bestLabel,
    confidence: Number(bestProb.toFixed(4)),
    domain: bestLabel,
    intent: mapLabelToSearchIntent(bestLabel),
    probs,
    modelVersion: model.version,
  };
}

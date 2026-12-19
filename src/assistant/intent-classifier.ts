import * as fs from 'fs';
import * as path from 'path';

export type TrainedIntentLabel = 'LEGAL' | 'ADMIN' | 'SCAM';
export type SearchIntentType = 'BENEFIT' | 'PROCEDURE' | 'SAFETY';

export interface IntentModelArtifact {
  version: string;
  labels: TrainedIntentLabel[];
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
  return 'BENEFIT';
}

export function classifyIntent(question: string): IntentPrediction | null {
  const model = loadModel();
  if (!model) return null;
  const feats = extractFeatures(question);
  if (!feats.length) return null;

  const scores = {} as Record<TrainedIntentLabel, number>;
  let maxScore = -Infinity;
  for (const label of model.labels) {
    let score = model.logPrior[label];
    const table = model.logLik[label] || {};
    const unk = model.unkLogLik[label];
    for (const f of feats) {
      const v = table[f];
      score += v !== undefined ? v : unk;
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

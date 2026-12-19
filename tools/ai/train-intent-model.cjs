'use strict';
// Bộ huấn luyện v0.1, giữ để đối chiếu. Mô hình đang dùng do train-intent-model-v0.2.cjs tạo ra.

const fs = require('fs');
const path = require('path');

const DATASET_PATH = path.resolve(__dirname, '../../data/training/intent-dataset-v0.1.json');
const MODEL_PATH = path.resolve(__dirname, '../../data/training/intent-model-v0.1.json');

const LABELS = ['LEGAL', 'ADMIN', 'SCAM'];

function fold(text) {
  return String(text || '')
    .toLowerCase()
    .replace(/đ/g, 'd')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function extractFeatures(text) {
  const folded = fold(text);
  if (!folded) return [];
  const words = folded.split(' ').filter(Boolean);
  const feats = [];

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

function trainMultinomialNB(records, alpha = 0.5) {
  const docCount = {};
  const tokenCounts = {};
  const totalTokens = {};
  const vocab = new Set();

  for (const label of LABELS) {
    docCount[label] = 0;
    tokenCounts[label] = Object.create(null);
    totalTokens[label] = 0;
  }

  for (const row of records) {
    if (!LABELS.includes(row.intent_label)) continue;
    const label = row.intent_label;
    docCount[label] += 1;
    const feats = extractFeatures(row.question);
    for (const f of feats) {
      vocab.add(f);
      tokenCounts[label][f] = (tokenCounts[label][f] || 0) + 1;
      totalTokens[label] += 1;
    }
  }

  const totalDocs = LABELS.reduce((s, l) => s + docCount[l], 0);
  const vocabSize = vocab.size;
  const logPrior = {};
  const unkLogLik = {};
  const logLik = {};

  for (const label of LABELS) {
    logPrior[label] = Math.log((docCount[label] + 1) / (totalDocs + LABELS.length));
    const denom = totalTokens[label] + alpha * vocabSize;
    unkLogLik[label] = Math.log(alpha / denom);
    logLik[label] = Object.create(null);
    for (const f of vocab) {
      const c = tokenCounts[label][f] || 0;
      if (c > 0) {
        logLik[label][f] = Math.log((c + alpha) / denom);
      }
    }
  }

  return {
    version: 'intent-nb-v0.1',
    trainedAt: new Date().toISOString(),
    labels: LABELS,
    alpha,
    vocabSize,
    trainDocs: totalDocs,
    logPrior,
    unkLogLik,
    logLik,
  };
}

function predictNB(model, question) {
  const feats = extractFeatures(question);
  const scores = {};
  let maxScore = -Infinity;
  for (const label of model.labels) {
    let score = model.logPrior[label];
    const table = model.logLik[label];
    const unk = model.unkLogLik[label];
    for (const f of feats) {
      score += table[f] !== undefined ? table[f] : unk;
    }
    scores[label] = score;
    if (score > maxScore) maxScore = score;
  }

  let sumExp = 0;
  const probs = {};
  for (const label of model.labels) {
    const e = Math.exp(scores[label] - maxScore);
    probs[label] = e;
    sumExp += e;
  }
  let bestLabel = model.labels[0];
  let bestProb = -1;
  for (const label of model.labels) {
    probs[label] /= sumExp;
    if (probs[label] > bestProb) {
      bestProb = probs[label];
      bestLabel = label;
    }
  }
  return { label: bestLabel, confidence: bestProb, probs };
}

function evaluate3Class(model, rows, name) {
  const subset = rows.filter((r) => LABELS.includes(r.intent_label));
  let correct = 0;
  const tp = { LEGAL: 0, ADMIN: 0, SCAM: 0 };
  const fp = { LEGAL: 0, ADMIN: 0, SCAM: 0 };
  const fn = { LEGAL: 0, ADMIN: 0, SCAM: 0 };

  for (const r of subset) {
    const pred = predictNB(model, r.question).label;
    if (pred === r.intent_label) {
      correct += 1;
      tp[pred] += 1;
    } else {
      fp[pred] += 1;
      fn[r.intent_label] += 1;
    }
  }

  const acc = subset.length ? (correct / subset.length) * 100 : 0;
  const perClass = {};
  for (const l of LABELS) {
    const p = tp[l] + fp[l] ? tp[l] / (tp[l] + fp[l]) : 0;
    const rec = tp[l] + fn[l] ? tp[l] / (tp[l] + fn[l]) : 0;
    const f1 = p + rec ? (2 * p * rec) / (p + rec) : 0;
    perClass[l] = {
      precision: Number((p * 100).toFixed(2)),
      recall: Number((rec * 100).toFixed(2)),
      f1: Number((f1 * 100).toFixed(2)),
    };
  }
  console.log(`[${name}] total=${subset.length} correct=${correct} accuracy=${acc.toFixed(2)}%`);
  console.log(`  per-class:`, JSON.stringify(perClass));
  return { total: subset.length, correct, accuracy: Number(acc.toFixed(2)), perClass };
}

function main() {
  const rows = JSON.parse(fs.readFileSync(DATASET_PATH, 'utf8'));
  const trainRows = rows.filter((r) => r.split === 'train');
  const valRows = rows.filter((r) => r.split === 'validation');
  const testCoreRows = rows.filter((r) => r.split === 'test' && r.data_type === 'core_topic');
  const testAdvRows = rows.filter((r) => r.split === 'test' && r.data_type === 'adversarial');

  const model = trainMultinomialNB(trainRows, 0.5);
  const metrics = {
    train: evaluate3Class(model, trainRows, 'train (core)'),
    validation: evaluate3Class(model, valRows, 'validation (core)'),
    testCore: evaluate3Class(model, testCoreRows, 'test (core)'),
    testAdversarial3Class: evaluate3Class(model, testAdvRows, 'test (adversarial 3-class)'),
  };

  model.metrics = metrics;
  fs.writeFileSync(MODEL_PATH, JSON.stringify(model), 'utf8');
  console.log(`Saved trained model to ${MODEL_PATH} (vocabSize=${model.vocabSize})`);
}

main();

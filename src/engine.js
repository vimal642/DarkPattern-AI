import { CATEGORY_META, DARK_CATEGORIES, EVIDENCE_PATTERNS } from "./catalog.js";
import { NaiveBayesClassifier } from "./classifier.js";
import { extractHtmlSignals, stripHtmlToText } from "./signals.js";
import { TRAINING_SAMPLES } from "./training-data.js";

const DEFAULT_CLASSIFIER = new NaiveBayesClassifier(1.0).fit(TRAINING_SAMPLES);

export function createDefaultClassifier() {
  return DEFAULT_CLASSIFIER;
}

export function splitIntoSentences(text) {
  return String(text || "")
    .split(/(?<=[.!?])\s+|\n+/)
    .map((s) => s.trim())
    .filter((s) => s.length >= 6);
}

function findEvidenceSpans(text) {
  const rawSpans = [];

  for (const rule of EVIDENCE_PATTERNS) {
    const regex = new RegExp(rule.regex.source, rule.regex.flags);
    let match;
    while ((match = regex.exec(text)) !== null) {
      rawSpans.push({
        start: match.index,
        end: match.index + match[0].length,
        text: match[0],
        category: rule.category,
        reason: rule.reason
      });
    }
  }

  // Sort by start offset, preferring longer spans when starting at same position
  rawSpans.sort((a, b) => a.start - b.start || (b.end - b.start) - (a.end - a.start));

  // Deduplicate overlapping spans
  const spans = [];
  for (const span of rawSpans) {
    const last = spans[spans.length - 1];
    if (!last || span.start >= last.end) {
      spans.push(span);
    }
  }
  return spans;
}

function scoreToGrade(riskScore) {
  if (riskScore <= 12) return { grade: "A", verdict: "Transparent & Respectful" };
  if (riskScore <= 28) return { grade: "B", verdict: "Mostly Clear" };
  if (riskScore <= 48) return { grade: "C", verdict: "Moderate Persuasion Cues" };
  if (riskScore <= 70) return { grade: "D", verdict: "High Manipulation Risk" };
  return { grade: "F", verdict: "Severe Dark Pattern Alert" };
}

function isBenignReassurance(sentence) {
  return /\b(?:never\s+auto[\s-]?(?:charges?|renews?)|will\s+not\s+auto[\s-]?(?:charge|renew)|no\s+hidden\s+(?:fees?|charges?|costs?)|do\s+not\s+sell\s+your\s+personal|essential\s+cookies\s+only\s+by\s+default)\b/i.test(
    sentence
  );
}

/**
 * Main hybrid analysis pipeline:
 * 1) Optional HTML DOM signal extraction
 * 2) Multinomial Naive Bayes NLP classification (document + sentence level)
 * 3) Evidence span matching for explainability
 * 4) Risk score aggregation, grading, and ethical rewrite suggestions
 */
export function analyzeContent(rawInput, options = {}) {
  const mode = options.mode === "html" ? "html" : "text";
  const classifier = options.classifier || DEFAULT_CLASSIFIER;
  const input = String(rawInput || "").trim();

  if (!input) {
    return {
      mode,
      analyzedText: "",
      riskScore: 0,
      grade: "A",
      verdict: "Enter text or HTML to scan",
      primaryCategory: "benign",
      categories: [],
      probabilities: {},
      evidenceSpans: [],
      htmlSignals: [],
      sentences: [],
      rewrites: []
    };
  }

  const htmlSignals = mode === "html" ? extractHtmlSignals(input) : [];
  const analyzedText = mode === "html" ? stripHtmlToText(input) : input;
  const evidenceSpans = findEvidenceSpans(analyzedText);
  const docPrediction = classifier.predict(analyzedText);
  const sentenceTexts = splitIntoSentences(analyzedText);

  const sentenceAnalysis = sentenceTexts.map((sentence) => {
    const pred = classifier.predict(sentence);
    const localSpans = findEvidenceSpans(sentence);
    return {
      text: sentence,
      label: pred.label,
      confidence: Number((pred.confidence * 100).toFixed(1)),
      hasEvidence: localSpans.length > 0,
      probabilities: pred.probabilities
    };
  });

  // Aggregate signals per dark category
  const categoryStats = new Map();
  for (const cat of DARK_CATEGORIES) {
    categoryStats.set(cat, {
      id: cat,
      ...CATEGORY_META[cat],
      evidenceCount: 0,
      signalCount: 0,
      sentenceHits: 0,
      nbScore: Number(((docPrediction.probabilities[cat] || 0) * 100).toFixed(1)),
      peakSentenceScore: 0,
      riskContribution: 0
    });
  }

  for (const span of evidenceSpans) {
    const entry = categoryStats.get(span.category);
    if (entry) entry.evidenceCount += 1;
  }

  for (const sig of htmlSignals) {
    const entry = categoryStats.get(sig.category);
    if (entry) entry.signalCount += 1;
  }

  for (const sent of sentenceAnalysis) {
    const isReassuring = isBenignReassurance(sent.text) && !sent.hasEvidence;
    if (sent.label !== "benign" && !isReassuring && (sent.confidence >= 65 || sent.hasEvidence)) {
      const entry = categoryStats.get(sent.label);
      if (entry) {
        entry.sentenceHits += 1;
        entry.peakSentenceScore = Math.max(entry.peakSentenceScore, sent.confidence);
      }
    }
  }

  // Compute transparent, bounded risk score (0–100)
  let totalRisk = 0;
  const detectedCategories = [];

  for (const entry of categoryStats.values()) {
    const active = entry.evidenceCount > 0 || entry.signalCount > 0 || entry.sentenceHits > 0;
    if (active) {
      const base = entry.weight;
      const evidenceBonus = Math.min(entry.evidenceCount * 4, 8);
      const signalBonus = Math.min(entry.signalCount * 8, 12);
      const mlFactor = entry.evidenceCount > 0 || entry.signalCount > 0
        ? 1.0
        : Math.min(Math.max(entry.peakSentenceScore / 100, 0.35), 0.75);

      entry.riskContribution = Number(((base + evidenceBonus + signalBonus) * mlFactor).toFixed(1));
      entry.confidence = Number(
        Math.min(
          99,
          Math.max(
            entry.peakSentenceScore,
            entry.nbScore,
            entry.evidenceCount > 0 ? 78 + Math.min(entry.evidenceCount * 5, 18) : 0,
            entry.signalCount > 0 ? 82 : 0
          )
        ).toFixed(1)
      );
      totalRisk += entry.riskContribution;
      detectedCategories.push(entry);
    }
  }

  // Slight extra boost if multiple dark patterns stack together (compound manipulation)
  if (detectedCategories.length >= 3) totalRisk += 8;
  const riskScore = Math.min(100, Math.round(totalRisk));
  const { grade, verdict } = scoreToGrade(riskScore);

  detectedCategories.sort((a, b) => b.riskContribution - a.riskContribution);
  const primaryCategory = detectedCategories.length > 0 ? detectedCategories[0].id : "benign";

  const rewrites = detectedCategories.map((cat) => ({
    category: cat.id,
    label: cat.label,
    color: cat.color,
    tip: cat.tip,
    suggestion: cat.rewrite
  }));

  return {
    mode,
    analyzedText,
    riskScore,
    grade,
    verdict,
    primaryCategory,
    categories: detectedCategories,
    probabilities: Object.fromEntries(
      Object.entries(docPrediction.probabilities)
        .map(([k, v]) => [k, Number((v * 100).toFixed(1))])
        .sort((a, b) => b[1] - a[1])
    ),
    evidenceSpans,
    htmlSignals,
    sentences: sentenceAnalysis,
    rewrites,
    meta: {
      model: "Multinomial Naive Bayes (unigram + bigram, alpha=1.0) + Hybrid Signal Engine",
      privacy: "100% client-side — zero data leaves your browser",
      sentenceCount: sentenceAnalysis.length,
      timestamp: new Date().toISOString()
    }
  };
}

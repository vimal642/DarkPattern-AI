const STOPWORDS = new Set([
  "a", "an", "the", "is", "are", "was", "were", "be", "been", "to", "of", "and",
  "in", "for", "on", "with", "at", "by", "from", "as", "it", "this", "that", "or",
  "our", "your", "you", "we", "us", "they", "their", "so", "if", "can", "will"
]);

/**
 * Tokenizes text into normalized unigrams and bigrams.
 * Keeps negation cues ("not", "no", "don't", "uncheck", "untick") because they are
 * critical signals for trick questions and confirmshaming.
 */
export function extractFeatures(text) {
  const normalized = String(text || "")
    .toLowerCase()
    .replace(/[’‘]/g, "'")
    .replace(/[^a-z0-9'\s$]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  if (!normalized) return [];

  const rawTokens = normalized.split(" ").filter(Boolean);
  const unigrams = rawTokens.filter((tok) => tok.length > 1 && !STOPWORDS.has(tok));
  const features = [...unigrams];

  for (let i = 0; i < unigrams.length - 1; i++) {
    features.push(`${unigrams[i]}_${unigrams[i + 1]}`);
  }
  return features;
}

/**
 * Multinomial Naive Bayes classifier with Laplace smoothing (alpha = 1.0)
 * and numerically stable softmax probability normalization.
 */
export class NaiveBayesClassifier {
  constructor(alpha = 1.0) {
    this.alpha = alpha;
    this.docCounts = new Map();
    this.tokenCounts = new Map();
    this.totalTokens = new Map();
    this.vocabulary = new Set();
    this.totalDocs = 0;
  }

  fit(samples) {
    for (const sample of samples) {
      const { label, text } = sample;
      const features = extractFeatures(text);

      this.totalDocs += 1;
      this.docCounts.set(label, (this.docCounts.get(label) || 0) + 1);

      if (!this.tokenCounts.has(label)) {
        this.tokenCounts.set(label, new Map());
        this.totalTokens.set(label, 0);
      }

      const labelMap = this.tokenCounts.get(label);
      let labelTotal = this.totalTokens.get(label);

      for (const feat of features) {
        this.vocabulary.add(feat);
        labelMap.set(feat, (labelMap.get(feat) || 0) + 1);
        labelTotal += 1;
      }

      this.totalTokens.set(label, labelTotal);
    }
    return this;
  }

  predictProba(text) {
    const features = extractFeatures(text);
    const vocabSize = Math.max(this.vocabulary.size, 1);
    const logScores = new Map();
    let maxLog = -Infinity;

    for (const [label, docCount] of this.docCounts.entries()) {
      const prior = docCount / Math.max(this.totalDocs, 1);
      let score = Math.log(prior);

      const labelMap = this.tokenCounts.get(label);
      const denom = (this.totalTokens.get(label) || 0) + this.alpha * vocabSize;

      for (const feat of features) {
        const count = labelMap.get(feat) || 0;
        score += Math.log((count + this.alpha) / denom);
      }

      logScores.set(label, score);
      if (score > maxLog) maxLog = score;
    }

    // Numerically stable softmax
    let sumExp = 0;
    const expScores = new Map();
    for (const [label, score] of logScores.entries()) {
      const val = Math.exp(score - maxLog);
      expScores.set(label, val);
      sumExp += val;
    }

    const probabilities = {};
    for (const [label, val] of expScores.entries()) {
      probabilities[label] = val / (sumExp || 1);
    }
    return probabilities;
  }

  predict(text) {
    const probabilities = this.predictProba(text);
    let bestLabel = "benign";
    let bestProb = -1;

    for (const [label, prob] of Object.entries(probabilities)) {
      if (prob > bestProb) {
        bestProb = prob;
        bestLabel = label;
      }
    }

    return {
      label: bestLabel,
      confidence: bestProb,
      probabilities
    };
  }
}

/**
 * Lexicon-based sentiment scoring for campaign comments/captions — the Sentiment Analysis
 * module. Deliberately NOT an LLM call: this needs to run on potentially thousands of
 * comments at zero marginal cost and be fully explainable (which words moved the score).
 * English + common Hinglish/Hindi-transliteration terms, since the target market is India-first.
 */

const POSITIVE_WORDS = [
  "love", "amazing", "great", "awesome", "beautiful", "best", "perfect", "excellent",
  "fantastic", "good", "nice", "happy", "wow", "stunning", "gorgeous", "incredible",
  "recommend", "worth", "favorite", "favourite", "obsessed", "fire", "goals",
  "mast", "zabardast", "badhiya", "superb", "lovely", "yummy", "helpful",
];

const NEGATIVE_WORDS = [
  "hate", "worst", "bad", "terrible", "awful", "horrible", "disappointed", "disappointing",
  "scam", "fake", "waste", "poor", "boring", "ugly", "rude", "overpriced", "expensive",
  "broken", "never", "avoid", "regret", "bakwas", "ganda", "bekar", "fraud", "misleading",
];

const NEGATIONS = ["not", "no", "never", "nahi", "nahin"];
const INTENSIFIERS = ["very", "extremely", "so", "really", "bahut", "bohot"];

export type SentimentLabel = "positive" | "negative" | "neutral";

export interface TextSentiment {
  text: string;
  score: number; // -1 (very negative) to +1 (very positive)
  label: SentimentLabel;
  matchedWords: Array<{ word: string; polarity: "positive" | "negative"; negated: boolean }>;
}

export interface SentimentBreakdown {
  overallScore: number;
  overallLabel: SentimentLabel;
  positiveCount: number;
  negativeCount: number;
  neutralCount: number;
  perText: TextSentiment[];
}

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^\w\s']/g, " ")
    .split(/\s+/)
    .filter(Boolean);
}

export function scoreText(text: string): TextSentiment {
  const tokens = tokenize(text);
  const matchedWords: TextSentiment["matchedWords"] = [];
  let score = 0;

  for (let i = 0; i < tokens.length; i++) {
    const word = tokens[i];
    if (word === undefined) continue;
    const isPositive = POSITIVE_WORDS.includes(word);
    const isNegative = NEGATIVE_WORDS.includes(word);
    if (!isPositive && !isNegative) continue;

    // Look at up to 2 preceding tokens for a negation or intensifier.
    const precedingWindow = tokens.slice(Math.max(0, i - 2), i);
    const negated = precedingWindow.some((w) => NEGATIONS.includes(w));
    const intensified = precedingWindow.some((w) => INTENSIFIERS.includes(w));

    let weight = isPositive ? 1 : -1;
    if (negated) weight *= -1; // "not good" flips polarity
    if (intensified) weight *= 1.5;

    score += weight;
    matchedWords.push({ word, polarity: isPositive ? "positive" : "negative", negated });
  }

  // Normalize into [-1, 1] with a soft cap so one word-salad comment can't dominate a batch average.
  const normalized = Math.max(-1, Math.min(1, score / 4));
  const label: SentimentLabel = normalized > 0.15 ? "positive" : normalized < -0.15 ? "negative" : "neutral";

  return { text, score: Math.round(normalized * 100) / 100, label, matchedWords };
}

export function analyzeBatch(texts: string[]): SentimentBreakdown {
  const perText = texts.map(scoreText);
  const positiveCount = perText.filter((t) => t.label === "positive").length;
  const negativeCount = perText.filter((t) => t.label === "negative").length;
  const neutralCount = perText.filter((t) => t.label === "neutral").length;
  const overallScore = perText.length > 0 ? Math.round((perText.reduce((sum, t) => sum + t.score, 0) / perText.length) * 100) / 100 : 0;
  const overallLabel: SentimentLabel = overallScore > 0.15 ? "positive" : overallScore < -0.15 ? "negative" : "neutral";

  return { overallScore, overallLabel, positiveCount, negativeCount, neutralCount, perText };
}

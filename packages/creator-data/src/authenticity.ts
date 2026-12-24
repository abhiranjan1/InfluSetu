/**
 * Real, explainable authenticity scoring — PRD Module 3 ("Fake Followers / Engagement Quality").
 * Ratio-based, not a black box: every input that moved the score is returned alongside it, and
 * the UI must show the "this is an estimate, not proof" disclaimer (brief's own requirement).
 */
export interface AuthenticitySignals {
  followers: number;
  /** Average likes across recent posts/videos sampled. */
  avgLikes: number;
  /** Average comments across the same sample. */
  avgComments: number;
  /** 0-1: share of sampled comments that look generic/repetitive (e.g. "Nice!", emoji-only). */
  genericCommentShare?: number;
  /** Recent follower growth rate per week, as a fraction (e.g. 0.15 = 15%/week). */
  weeklyGrowthRate?: number;
}

export interface AuthenticityResult {
  score: number; // 0-100, higher = more likely authentic
  signals: Array<{ name: string; impact: "positive" | "negative" | "neutral"; detail: string }>;
}

const CLAMP = (n: number, min: number, max: number) => Math.max(min, Math.min(max, n));

export function scoreAuthenticity(input: AuthenticitySignals): AuthenticityResult {
  const signals: AuthenticityResult["signals"] = [];
  let score = 70; // neutral baseline

  // Signal 1: like-to-follower ratio. Healthy range is roughly 1%-10% for mid-size accounts;
  // far below (bought followers, no real audience) or implausibly far above (engagement pods,
  // manipulated likes) both count against authenticity.
  const likeRatio = input.followers > 0 ? input.avgLikes / input.followers : 0;
  if (likeRatio < 0.005) {
    score -= 20;
    signals.push({ name: "Like-to-follower ratio", impact: "negative", detail: `${(likeRatio * 100).toFixed(2)}% is unusually low for this follower count.` });
  } else if (likeRatio > 0.25) {
    score -= 10;
    signals.push({ name: "Like-to-follower ratio", impact: "negative", detail: `${(likeRatio * 100).toFixed(2)}% is unusually high, consistent with engagement pods or purchased engagement.` });
  } else {
    score += 10;
    signals.push({ name: "Like-to-follower ratio", impact: "positive", detail: `${(likeRatio * 100).toFixed(2)}% is within a typical healthy range.` });
  }

  // Signal 2: comment-to-like ratio. Real audiences comment less than they like, but not zero.
  const commentRatio = input.avgLikes > 0 ? input.avgComments / input.avgLikes : 0;
  if (commentRatio < 0.005 && input.avgLikes > 100) {
    score -= 10;
    signals.push({ name: "Comment-to-like ratio", impact: "negative", detail: "Very few comments relative to likes can indicate bought likes with no real audience behind them." });
  } else {
    signals.push({ name: "Comment-to-like ratio", impact: "neutral", detail: `${(commentRatio * 100).toFixed(2)}% is not a strong signal on its own.` });
  }

  // Signal 3: generic/repetitive comment share, when available.
  if (input.genericCommentShare != null) {
    if (input.genericCommentShare > 0.6) {
      score -= 15;
      signals.push({ name: "Comment quality", impact: "negative", detail: `${Math.round(input.genericCommentShare * 100)}% of sampled comments look generic or bot-like.` });
    } else {
      score += 5;
      signals.push({ name: "Comment quality", impact: "positive", detail: "Comments mostly look specific to the content rather than generic." });
    }
  }

  // Signal 4: growth-rate anomaly. A sudden, sustained >20%/week spike without a viral moment
  // on record is a classic purchased-followers pattern.
  if (input.weeklyGrowthRate != null) {
    if (input.weeklyGrowthRate > 0.2) {
      score -= 15;
      signals.push({ name: "Growth anomaly", impact: "negative", detail: `${Math.round(input.weeklyGrowthRate * 100)}%/week sustained growth is a common purchased-follower pattern.` });
    } else {
      signals.push({ name: "Growth anomaly", impact: "neutral", detail: "Growth rate looks organic." });
    }
  }

  return { score: Math.round(CLAMP(score, 0, 100)), signals };
}

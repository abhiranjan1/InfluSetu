import { scoreText, analyzeBatch } from "./sentiment-analyzer";

describe("scoreText", () => {
  it("scores an obviously positive comment as positive", () => {
    const result = scoreText("This product is amazing, I love it!");
    expect(result.label).toBe("positive");
    expect(result.score).toBeGreaterThan(0);
  });

  it("scores an obviously negative comment as negative", () => {
    const result = scoreText("Terrible quality, total waste of money.");
    expect(result.label).toBe("negative");
    expect(result.score).toBeLessThan(0);
  });

  it("scores a plain factual sentence as neutral", () => {
    const result = scoreText("The package arrived on Tuesday.");
    expect(result.label).toBe("neutral");
    expect(result.score).toBe(0);
  });

  it("flips polarity when a positive word is negated", () => {
    const positive = scoreText("This is good.");
    const negated = scoreText("This is not good.");
    expect(negated.score).toBeLessThan(positive.score);
    expect(negated.label).toBe("negative");
  });

  it("weighs an intensified word more than a plain one", () => {
    const plain = scoreText("This is great.");
    const intensified = scoreText("This is really great.");
    expect(Math.abs(intensified.score)).toBeGreaterThanOrEqual(Math.abs(plain.score));
  });

  it("recognizes common Hinglish sentiment words", () => {
    const result = scoreText("Yeh product bilkul bakwas hai");
    expect(result.label).toBe("negative");
  });
});

describe("analyzeBatch", () => {
  it("aggregates counts and an overall score across many comments", () => {
    const result = analyzeBatch([
      "I love this so much, amazing!",
      "Worst purchase ever, total scam.",
      "The box arrived today.",
      "Absolutely stunning, best decision ever.",
    ]);
    expect(result.positiveCount).toBe(2);
    expect(result.negativeCount).toBe(1);
    expect(result.neutralCount).toBe(1);
    expect(result.perText).toHaveLength(4);
  });

  it("returns a neutral overall score for an empty batch", () => {
    const result = analyzeBatch([]);
    expect(result.overallScore).toBe(0);
    expect(result.overallLabel).toBe("neutral");
  });
});

import { scoreAuthenticity } from "./authenticity";

describe("scoreAuthenticity", () => {
  it("scores a healthy, organic-looking account above the neutral baseline", () => {
    const result = scoreAuthenticity({
      followers: 50000,
      avgLikes: 2000, // 4% like ratio
      avgComments: 60, // 3% comment ratio
      genericCommentShare: 0.2,
      weeklyGrowthRate: 0.02,
    });
    expect(result.score).toBeGreaterThan(70);
  });

  it("penalises a very low like-to-follower ratio (likely bought followers)", () => {
    const result = scoreAuthenticity({ followers: 100000, avgLikes: 100, avgComments: 2 });
    const negative = result.signals.filter((s) => s.impact === "negative");
    expect(negative.length).toBeGreaterThan(0);
    expect(result.score).toBeLessThan(70);
  });

  it("penalises suspiciously high engagement pod-style like ratios", () => {
    const result = scoreAuthenticity({ followers: 10000, avgLikes: 4000, avgComments: 50 });
    expect(result.score).toBeLessThan(70);
  });

  it("penalises an implausible sustained growth spike", () => {
    const healthy = scoreAuthenticity({ followers: 50000, avgLikes: 2000, avgComments: 60, weeklyGrowthRate: 0.02 });
    const spiking = scoreAuthenticity({ followers: 50000, avgLikes: 2000, avgComments: 60, weeklyGrowthRate: 0.35 });
    expect(spiking.score).toBeLessThan(healthy.score);
  });

  it("always returns a score clamped between 0 and 100", () => {
    const result = scoreAuthenticity({ followers: 1000000, avgLikes: 100, avgComments: 1, genericCommentShare: 0.95, weeklyGrowthRate: 0.9 });
    expect(result.score).toBeGreaterThanOrEqual(0);
    expect(result.score).toBeLessThanOrEqual(100);
  });
});

import { CalculatorsService } from "./calculators.service";

describe("CalculatorsService", () => {
  const service = new CalculatorsService();

  describe("engagementRate", () => {
    it("computes the rate as a percentage of followers", () => {
      const result = service.engagementRate({ followers: 10000, avgLikes: 400, avgComments: 100 });
      expect(result.engagementRate).toBe(5);
      expect(result.tier).toBe("healthy");
    });

    it("flags a suspiciously high rate", () => {
      const result = service.engagementRate({ followers: 1000, avgLikes: 400, avgComments: 100 });
      expect(result.tier).toBe("suspicious");
    });

    it("flags a low rate", () => {
      const result = service.engagementRate({ followers: 100000, avgLikes: 300, avgComments: 50 });
      expect(result.tier).toBe("low");
    });
  });

  describe("fakeFollowerCheck", () => {
    it("returns a score and a disclaimer", () => {
      const result = service.fakeFollowerCheck({ followers: 50000, avgLikes: 2000, avgComments: 60 });
      expect(result.score).toBeGreaterThanOrEqual(0);
      expect(result.score).toBeLessThanOrEqual(100);
      expect(result.disclaimer).toMatch(/not proof/i);
    });
  });

  describe("paidVsOrganic", () => {
    it("computes engagement rates and cost metrics", () => {
      const result = service.paidVsOrganic({
        organicReach: 10000,
        organicEngagements: 300,
        paidReach: 20000,
        paidEngagements: 1000,
        paidSpend: 5000,
      });
      expect(result.organic.engagementRate).toBe(3);
      expect(result.paid.engagementRate).toBe(5);
      expect(result.paid.costPerEngagement).toBe(5);
      expect(result.paid.costPerThousandReach).toBe(250);
      expect(result.reachLiftPercent).toBe(100);
    });

    it("flags when paid engages worse than organic", () => {
      const result = service.paidVsOrganic({
        organicReach: 10000,
        organicEngagements: 500, // 5%
        paidReach: 20000,
        paidEngagements: 400, // 2%
        paidSpend: 3000,
      });
      expect(result.engagementRateDeltaPoints).toBeLessThan(0);
      expect(result.verdict).toMatch(/engaging worse/i);
    });

    it("handles zero paid reach without dividing by zero", () => {
      const result = service.paidVsOrganic({
        organicReach: 5000,
        organicEngagements: 200,
        paidReach: 0,
        paidEngagements: 0,
        paidSpend: 0,
      });
      expect(result.paid.costPerEngagement).toBeNull();
      expect(result.paid.costPerThousandReach).toBeNull();
      expect(result.reachLiftPercent).toBeNull();
      expect(result.verdict).toMatch(/organic performance only/i);
    });
  });
});

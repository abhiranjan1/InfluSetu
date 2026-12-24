import { Injectable } from "@nestjs/common";
import { scoreAuthenticity } from "@influsetu/creator-data";
import type { EngagementRateDto } from "./dto/engagement-rate.dto";
import type { FakeFollowerCheckDto } from "./dto/fake-follower-check.dto";
import type { PaidVsOrganicDto } from "./dto/paid-vs-organic.dto";

export type EngagementTier = "low" | "healthy" | "excellent" | "suspicious";

@Injectable()
export class CalculatorsService {
  /**
   * Free, no-login engagement-rate calculator — lead-gen tool per the PRD's "Free public
   * calculators" module. Pure arithmetic, no external API calls, zero marginal cost.
   */
  engagementRate(input: EngagementRateDto) {
    const rate = Math.round((((input.avgLikes + input.avgComments) / input.followers) * 100 + Number.EPSILON) * 100) / 100;
    let tier: EngagementTier;
    if (rate < 1) tier = "low";
    else if (rate <= 6) tier = "healthy";
    else if (rate <= 15) tier = "excellent";
    else tier = "suspicious";

    return {
      engagementRate: rate,
      tier,
      note:
        tier === "suspicious"
          ? "A rate this high is unusual at scale and can indicate engagement pods or purchased interactions."
          : "Typical healthy engagement is roughly 1%-6% for larger accounts and can run higher for small, niche audiences.",
    };
  }

  /**
   * Free fake-follower / authenticity risk checker — wraps the same scoring engine used
   * internally by Discovery, so the free tool and the paid product never disagree.
   */
  fakeFollowerCheck(input: FakeFollowerCheckDto) {
    const result = scoreAuthenticity(input);
    return {
      ...result,
      disclaimer: "This is an automated estimate based on public engagement patterns, not proof of fraud or authenticity.",
    };
  }

  /**
   * Paid-vs-organic performance comparison. Deliberately takes the numbers as input rather
   * than pulling them from an ad account — there is no ad-platform integration in this build,
   * so the honest version of this feature is a calculator the agency feeds its own export
   * into, not a live Meta/Google Ads connection (that would need its own OAuth + API work).
   */
  paidVsOrganic(input: PaidVsOrganicDto) {
    const organicEngagementRate = input.organicReach > 0 ? (input.organicEngagements / input.organicReach) * 100 : 0;
    const paidEngagementRate = input.paidReach > 0 ? (input.paidEngagements / input.paidReach) * 100 : 0;
    const costPerEngagement = input.paidEngagements > 0 ? input.paidSpend / input.paidEngagements : null;
    const costPerThousandReach = input.paidReach > 0 ? (input.paidSpend / input.paidReach) * 1000 : null;
    const reachLift =
      input.organicReach > 0 && input.paidReach > 0 ? ((input.paidReach - input.organicReach) / input.organicReach) * 100 : null;
    const engagementRateDelta = paidEngagementRate - organicEngagementRate;

    let verdict: string;
    if (input.paidReach === 0) {
      verdict = "No paid data to compare — this is organic performance only.";
    } else if (engagementRateDelta > 0.5) {
      verdict = "Paid reach is converting to engagement at a notably higher rate than organic — the spend is working efficiently, not just buying reach.";
    } else if (engagementRateDelta < -0.5) {
      verdict = "Paid reach is engaging worse than organic — you're paying for impressions, not real interest. Consider tighter targeting or different creative.";
    } else {
      verdict = "Paid and organic engagement rates are roughly comparable — the paid spend is mainly buying incremental reach, not better engagement quality.";
    }

    return {
      organic: { reach: input.organicReach, engagements: input.organicEngagements, engagementRate: round2(organicEngagementRate) },
      paid: {
        reach: input.paidReach,
        engagements: input.paidEngagements,
        engagementRate: round2(paidEngagementRate),
        spend: input.paidSpend,
        costPerEngagement: costPerEngagement != null ? round2(costPerEngagement) : null,
        costPerThousandReach: costPerThousandReach != null ? round2(costPerThousandReach) : null,
      },
      reachLiftPercent: reachLift != null ? round2(reachLift) : null,
      engagementRateDeltaPoints: round2(engagementRateDelta),
      verdict,
    };
  }
}

function round2(n: number): number {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

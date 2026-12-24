import { Injectable, NotFoundException } from "@nestjs/common";
import { getCreatorDataProvider, scoreAuthenticity, type Platform, type CreatorProfile } from "@influsetu/creator-data";

@Injectable()
export class CreatorsService {
  async getProfile(platform: Platform, handle: string) {
    const provider = getCreatorDataProvider(platform);
    const profile = await provider.getCreatorProfile(handle, platform);
    if (!profile) {
      throw new NotFoundException(`No ${platform} profile found for "${handle}".`);
    }

    const authenticity = scoreAuthenticity(this.deriveSignals(profile));

    return { provider: provider.name, profile, authenticity };
  }

  /**
   * The CreatorProfile shape doesn't carry raw per-post like/comment data (providers return
   * aggregate engagementRate, not a post sample), so we derive approximate signals from what
   * IS available. This is explicitly an estimate — the authenticity result's `signals` array
   * says so for every input, and the UI must show the disclaimer per the PRD.
   */
  private deriveSignals(profile: CreatorProfile) {
    const followers = profile.followers.value ?? 0;
    const engagementRate = profile.engagementRate.value ?? 0;
    const totalEngagementPerPost = followers * (engagementRate / 100);

    const history = profile.followersHistory;
    let weeklyGrowthRate: number | undefined;
    const firstPoint = history[0];
    const lastPoint = history[history.length - 1];
    if (history.length >= 2 && firstPoint && lastPoint) {
      const weeks = history.length - 1;
      weeklyGrowthRate = firstPoint.followers > 0 ? (lastPoint.followers - firstPoint.followers) / firstPoint.followers / weeks : undefined;
    }

    return {
      followers,
      avgLikes: Math.round(totalEngagementPerPost * 0.8),
      avgComments: Math.round(totalEngagementPerPost * 0.2),
      weeklyGrowthRate,
    };
  }
}

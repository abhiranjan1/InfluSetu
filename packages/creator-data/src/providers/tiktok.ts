import type { CreatorDataProvider, CreatorSearchFilters, CreatorSearchResult, CreatorProfile, Platform } from "../types";

interface TikTokUserInfoResponse {
  data?: {
    user?: {
      display_name?: string;
      follower_count?: number;
      video_count?: number;
      likes_count?: number;
    };
  };
  error?: { code: string; message: string };
}

/**
 * Real TikTok adapter — and a genuine platform limitation, not a missing feature.
 *
 * Unlike Meta's `business_discovery` (which lets ANY app with an IG Business account look up
 * ANY OTHER public IG Business/Creator account by username), TikTok's Display API only
 * returns data for the user who completed OAuth login with YOUR app. There is no public,
 * arbitrary-handle lookup endpoint — TikTok's Research API (which does something closer to
 * that) is restricted to approved academic/safety researchers, not commercial SaaS products.
 *
 * So: `searchCreators` is not implementable at all (no discovery endpoint exists for any
 * provider, mock or real). `getCreatorProfile` only works for a creator who has personally
 * connected their TikTok account to InfluSetu via Login Kit and whose resulting access token
 * is passed in — it cannot look up an arbitrary `@handle` the way the Instagram adapter can.
 * This is why TikTok discovery stays "self-serve only" rather than "search any creator": that
 * gap is TikTok's platform policy, not something more engineering can close here.
 */
export class TikTokProvider implements CreatorDataProvider {
  readonly name = "tiktok-display-api-self-connect-only";

  async searchCreators(_filters: CreatorSearchFilters): Promise<CreatorSearchResult[]> {
    throw new Error(
      "TikTok has no public discovery/search endpoint for arbitrary creators (Display API is self-connect only; " +
        "the Research API that comes closer is restricted to approved researchers, not commercial products). " +
        "Use CREATOR_DATA_PROVIDER_MODE=mock for TikTok demo data, or ask creators to connect their own account.",
    );
  }

  /**
   * `handle` here is actually expected to be the creator's own TikTok OAuth access token
   * (obtained after they complete Login Kit on InfluSetu) — not a `@handle` string, because
   * TikTok's API has no way to look up anyone else's profile. The `platform` param is unused
   * (always TIKTOK) but kept to satisfy the shared CreatorDataProvider interface. This is
   * documented in docs/API_INTEGRATIONS.md rather than silently pretending it works like Instagram.
   */
  async getCreatorProfile(accessToken: string, _platform: Platform = "TIKTOK"): Promise<CreatorProfile | null> {
    if (!accessToken) {
      throw new Error(
        "TikTok profile lookup requires the creator's own OAuth access token from TikTok Login Kit — " +
          "there is no way to fetch another creator's TikTok stats without their consent.",
      );
    }

    const res = await fetch(
      "https://open.tiktokapis.com/v2/user/info/?fields=display_name,follower_count,video_count,likes_count",
      { headers: { Authorization: `Bearer ${accessToken}` } },
    );
    const data = (await res.json()) as TikTokUserInfoResponse;

    if (data.error || !data.data?.user) return null;
    const user = data.data.user;

    return {
      handle: user.display_name ?? "unknown",
      platform: "TIKTOK",
      displayName: user.display_name ?? "Unknown",
      niche: null,
      location: null,
      followers: { value: user.follower_count ?? null, label: user.follower_count != null ? "VERIFIED" : "UNAVAILABLE" },
      // TikTok's Display API exposes likes_count (lifetime) and video_count, not a per-post
      // engagement rate — computing one would need per-video breakdown, a separate endpoint.
      engagementRate: { value: null, label: "UNAVAILABLE" },
      followersHistory: [],
      audience: {
        topAgeRange: { value: null, label: "UNAVAILABLE" },
        genderSplit: { value: null, label: "UNAVAILABLE" },
        topCountry: { value: null, label: "UNAVAILABLE" },
      },
      freshness: { capturedAt: new Date().toISOString() },
    };
  }
}

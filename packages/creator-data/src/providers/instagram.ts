import type { CreatorDataProvider, CreatorSearchFilters, CreatorSearchResult, CreatorProfile } from "../types";

const GRAPH_API_VERSION = "v21.0";

interface BusinessDiscoveryResponse {
  business_discovery?: {
    username: string;
    name?: string;
    followers_count?: number;
    media_count?: number;
    media?: { data: Array<{ like_count?: number; comments_count?: number }> };
  };
  error?: { message: string };
}

/**
 * Real Meta Graph API adapter. Uses `business_discovery`, which looks up a public
 * Business/Creator account's metrics WITHOUT that creator connecting their own account —
 * see the PRD's "Data/API sourcing reality check". Requires:
 *   - META_ACCESS_TOKEN: a token for YOUR OWN Instagram Business/Creator account
 *     (business_discovery is called "as" your own linked IG Business account)
 *   - Advanced Access approval from Meta App Review to look up accounts you don't own
 *     at any real volume; Standard Access works only for limited testing.
 * Search is not a Meta Graph API capability for arbitrary creators — this provider only
 * implements getCreatorProfile. Pair it with a seed list (saved lists, CSV import) or an
 * aggregator provider for discovery-by-filter.
 */
export class InstagramGraphProvider implements CreatorDataProvider {
  readonly name = "instagram-graph-direct";

  constructor(
    private readonly accessToken = process.env.META_ACCESS_TOKEN ?? "",
    private readonly igBusinessId = process.env.META_IG_BUSINESS_ID ?? "",
  ) {}

  async searchCreators(_filters: CreatorSearchFilters): Promise<CreatorSearchResult[]> {
    throw new Error(
      "InstagramGraphProvider has no native search — business_discovery looks up one handle at a time. " +
        "Use a seed list or the aggregator provider for filtered discovery.",
    );
  }

  async getCreatorProfile(handle: string): Promise<CreatorProfile | null> {
    if (!this.accessToken || !this.igBusinessId) {
      throw new Error(
        "META_ACCESS_TOKEN / META_IG_BUSINESS_ID are not configured. See .env.example and docs/API_INTEGRATIONS.md.",
      );
    }

    const fields = `business_discovery.username(${handle}){username,name,followers_count,media_count,media.limit(12){like_count,comments_count}}`;
    const url = `https://graph.facebook.com/${GRAPH_API_VERSION}/${this.igBusinessId}?fields=${encodeURIComponent(
      fields,
    )}&access_token=${this.accessToken}`;

    const res = await fetch(url);
    const data = (await res.json()) as BusinessDiscoveryResponse;

    if (data.error || !data.business_discovery) {
      // A missing/private account returns no business_discovery object, not a thrown error —
      // surface it as "not found" rather than crashing the search flow.
      return null;
    }

    const bd = data.business_discovery;
    const media = bd.media?.data ?? [];
    const totalEngagement = media.reduce((sum, m) => sum + (m.like_count ?? 0) + (m.comments_count ?? 0), 0);
    const engagementRate =
      media.length > 0 && bd.followers_count
        ? Math.round(((totalEngagement / media.length / bd.followers_count) * 100 + Number.EPSILON) * 100) / 100
        : null;

    return {
      handle: bd.username,
      platform: "INSTAGRAM",
      displayName: bd.name ?? bd.username,
      niche: null,
      location: null,
      followers: { value: bd.followers_count ?? null, label: "VERIFIED" },
      engagementRate: { value: engagementRate, label: engagementRate != null ? "VERIFIED" : "UNAVAILABLE" },
      followersHistory: [], // Meta does not expose historical follower counts; built up over time by CreatorMetric snapshots.
      audience: {
        topAgeRange: { value: null, label: "UNAVAILABLE" }, // Audience demographics require the creator's own account to be connected (Instagram Insights), not business_discovery.
        genderSplit: { value: null, label: "UNAVAILABLE" },
        topCountry: { value: null, label: "UNAVAILABLE" },
      },
      freshness: { capturedAt: new Date().toISOString() },
    };
  }
}

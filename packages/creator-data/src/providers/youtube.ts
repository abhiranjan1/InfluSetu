import type { CreatorDataProvider, CreatorSearchFilters, CreatorSearchResult, CreatorProfile } from "../types";

interface YTSearchItem {
  id: { channelId: string };
}
interface YTChannel {
  id: string;
  snippet: { title: string; country?: string };
  statistics: { subscriberCount?: string; videoCount?: string; viewCount?: string };
}

/**
 * Real YouTube Data API v3 adapter. Needs YOUTUBE_API_KEY (see .env.example). Free to the
 * default quota (10,000 units/day); search.list costs 100 units, channels.list costs 1 unit
 * per channel, so a 10-result search + profile lookups is well inside the free daily quota
 * at low volume — see the Research & Strategy doc's cost table.
 */
export class YouTubeDataProvider implements CreatorDataProvider {
  readonly name = "youtube-data-direct";

  constructor(private readonly apiKey = process.env.YOUTUBE_API_KEY ?? "") {}

  private assertKey() {
    if (!this.apiKey) {
      throw new Error("YOUTUBE_API_KEY is not configured. See .env.example and docs/API_INTEGRATIONS.md.");
    }
  }

  async searchCreators(filters: CreatorSearchFilters): Promise<CreatorSearchResult[]> {
    this.assertKey();
    const q = filters.niche ?? "";
    const limit = Math.min(filters.limit ?? 10, 25);

    const searchUrl = new URL("https://www.googleapis.com/youtube/v3/search");
    searchUrl.search = new URLSearchParams({
      part: "snippet",
      type: "channel",
      q,
      maxResults: String(limit),
      key: this.apiKey,
    }).toString();

    const searchRes = await fetch(searchUrl);
    const searchData = (await searchRes.json()) as { items?: YTSearchItem[] };
    const channelIds = (searchData.items ?? []).map((i) => i.id.channelId).filter(Boolean);
    if (channelIds.length === 0) return [];

    return this.channelsToResults(channelIds, filters);
  }

  async getCreatorProfile(handle: string): Promise<CreatorProfile | null> {
    this.assertKey();
    const url = new URL("https://www.googleapis.com/youtube/v3/channels");
    url.search = new URLSearchParams({
      part: "snippet,statistics",
      forHandle: handle.replace(/^@/, ""),
      key: this.apiKey,
    }).toString();

    const res = await fetch(url);
    const data = (await res.json()) as { items?: YTChannel[] };
    const channel = data.items?.[0];
    if (!channel) return null;

    const followers = channel.statistics.subscriberCount ? Number(channel.statistics.subscriberCount) : null;

    return {
      handle,
      platform: "YOUTUBE",
      displayName: channel.snippet.title,
      niche: null,
      location: channel.snippet.country ?? null,
      followers: { value: followers, label: followers != null ? "VERIFIED" : "UNAVAILABLE" },
      // YouTube's public API does not expose engagement rate directly; it needs a per-video
      // likes/comments/views rollup (a further quota cost) — left UNAVAILABLE at this layer.
      engagementRate: { value: null, label: "UNAVAILABLE" },
      followersHistory: [],
      audience: {
        topAgeRange: { value: null, label: "UNAVAILABLE" },
        genderSplit: { value: null, label: "UNAVAILABLE" },
        topCountry: { value: channel.snippet.country ?? null, label: channel.snippet.country ? "VERIFIED" : "UNAVAILABLE" },
      },
      freshness: { capturedAt: new Date().toISOString() },
    };
  }

  private async channelsToResults(channelIds: string[], filters: CreatorSearchFilters): Promise<CreatorSearchResult[]> {
    const url = new URL("https://www.googleapis.com/youtube/v3/channels");
    url.search = new URLSearchParams({
      part: "snippet,statistics",
      id: channelIds.join(","),
      key: this.apiKey,
    }).toString();

    const res = await fetch(url);
    const data = (await res.json()) as { items?: YTChannel[] };

    let results: CreatorSearchResult[] = (data.items ?? []).map((channel) => {
      const followers = channel.statistics.subscriberCount ? Number(channel.statistics.subscriberCount) : null;
      return {
        handle: channel.id,
        platform: "YOUTUBE" as const,
        displayName: channel.snippet.title,
        niche: filters.niche ?? null,
        location: channel.snippet.country ?? null,
        followers: { value: followers, label: followers != null ? "VERIFIED" : "UNAVAILABLE" },
        engagementRate: { value: null, label: "UNAVAILABLE" },
      };
    });

    if (filters.minFollowers != null) {
      results = results.filter((r) => (r.followers.value ?? 0) >= filters.minFollowers!);
    }
    if (filters.maxFollowers != null) {
      results = results.filter((r) => (r.followers.value ?? 0) <= filters.maxFollowers!);
    }

    return results;
  }
}

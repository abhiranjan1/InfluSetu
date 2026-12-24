import type { CreatorDataProvider } from "./types";
import { MockCreatorDataProvider } from "./providers/mock";
import { InstagramGraphProvider } from "./providers/instagram";
import { YouTubeDataProvider } from "./providers/youtube";
import { TikTokProvider } from "./providers/tiktok";

export * from "./types";
export * from "./authenticity";
export { MockCreatorDataProvider } from "./providers/mock";
export { InstagramGraphProvider } from "./providers/instagram";
export { YouTubeDataProvider } from "./providers/youtube";
export { TikTokProvider } from "./providers/tiktok";

/**
 * Picks the active provider from CREATOR_DATA_PROVIDER_MODE (see .env.example):
 *   - "mock"   (default): deterministic fake data, zero external calls, zero cost.
 *   - "direct": real Meta/YouTube/TikTok adapters — needs META_ACCESS_TOKEN / YOUTUBE_API_KEY /
 *     a creator's own TikTok OAuth token (see providers/tiktok.ts for why TikTok works
 *     differently — it has no arbitrary-handle lookup, unlike Instagram's business_discovery).
 *   - "aggregator": not yet implemented — open question in the Research & Strategy doc
 *     (needs a vendor chosen + a real quote before building this adapter).
 * Discovery/analytics code should call this once (e.g. in a Nest provider factory) rather
 * than importing a concrete class, so the switch stays a one-line config change.
 */
export function getCreatorDataProvider(platform: "INSTAGRAM" | "YOUTUBE" | "TIKTOK" = "INSTAGRAM"): CreatorDataProvider {
  const mode = process.env.CREATOR_DATA_PROVIDER_MODE ?? "mock";

  if (mode === "mock") {
    return new MockCreatorDataProvider();
  }

  if (mode === "direct") {
    if (platform === "YOUTUBE") return new YouTubeDataProvider();
    if (platform === "INSTAGRAM") return new InstagramGraphProvider();
    if (platform === "TIKTOK") return new TikTokProvider();
  }

  throw new Error(`Unknown CREATOR_DATA_PROVIDER_MODE "${mode}" — use "mock" or "direct".`);
}

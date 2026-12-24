import type { CreatorDataProvider, CreatorSearchFilters, CreatorSearchResult, CreatorProfile, Platform } from "../types";

const NICHES = ["beauty", "fitness", "tech", "food", "fashion", "travel", "gaming", "finance"];
const LOCATIONS = ["Mumbai", "Delhi", "Bengaluru", "Pune", "Hyderabad", "Chennai", "Jaipur", "Lucknow"];
const SAMPLE_HANDLES = [
  "ritika.styles", "arjun.fit", "thetechbhai", "foodiewithpriya", "wanderlust.rahul",
  "gamergirl.sneha", "moneymindset.in", "glowwithneha", "fitnessfreak.kabir", "cityeats.delhi",
  "traveldiaries.meera", "codewithaman", "beautybynisha", "fashionfwd.rohan", "gamingwithvikram",
];

/** Deterministic pseudo-random float in [0,1) seeded by a string, so the same handle always
 * returns the same numbers — a real-feeling dev/demo dataset with no external API calls. */
function seededRandom(seed: string): number {
  let hash = 0;
  for (let i = 0; i < seed.length; i++) {
    hash = (hash << 5) - hash + seed.charCodeAt(i);
    hash |= 0;
  }
  return (Math.abs(hash) % 10000) / 10000;
}

function buildResult(handle: string, platform: Platform): CreatorSearchResult {
  const r1 = seededRandom(handle + platform + "followers");
  const r2 = seededRandom(handle + platform + "engagement");
  const followers = Math.round(2000 + r1 * 498000);
  const engagementRate = Math.round((1 + r2 * 9) * 100) / 100;
  return {
    handle,
    platform,
    displayName: handle.replace(/[._]/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()),
    niche: NICHES[Math.floor(seededRandom(handle + "niche") * NICHES.length)] ?? null,
    location: LOCATIONS[Math.floor(seededRandom(handle + "loc") * LOCATIONS.length)] ?? null,
    followers: { value: followers, label: "ESTIMATED" },
    engagementRate: { value: engagementRate, label: "ESTIMATED" },
  };
}

/**
 * Mock provider: realistic, deterministic fake data for local development and demos, with
 * zero external calls and zero marginal cost. Swap CREATOR_DATA_PROVIDER_MODE to "direct"
 * once real Meta/YouTube credentials are provisioned (see .env.example).
 */
export class MockCreatorDataProvider implements CreatorDataProvider {
  readonly name = "mock";

  async searchCreators(filters: CreatorSearchFilters): Promise<CreatorSearchResult[]> {
    const platform = filters.platform ?? "INSTAGRAM";
    const limit = filters.limit ?? 10;
    let results = SAMPLE_HANDLES.map((handle) => buildResult(handle, platform));

    if (filters.niche) {
      const niche = filters.niche.toLowerCase();
      results = results.filter((r) => r.niche === niche);
    }
    if (filters.location) {
      results = results.filter((r) => r.location?.toLowerCase() === filters.location!.toLowerCase());
    }
    if (filters.minFollowers != null) {
      results = results.filter((r) => (r.followers.value ?? 0) >= filters.minFollowers!);
    }
    if (filters.maxFollowers != null) {
      results = results.filter((r) => (r.followers.value ?? 0) <= filters.maxFollowers!);
    }
    if (filters.minEngagementRate != null) {
      results = results.filter((r) => (r.engagementRate.value ?? 0) >= filters.minEngagementRate!);
    }

    return results.slice(0, limit);
  }

  async getCreatorProfile(handle: string, platform: Platform): Promise<CreatorProfile | null> {
    const base = buildResult(handle, platform);
    const now = Date.now();
    const followersHistory = Array.from({ length: 6 }, (_, i) => {
      const weeksAgo = 5 - i;
      const drift = seededRandom(handle + platform + `week${i}`) * 0.08 - 0.02;
      const followers = Math.round((base.followers.value ?? 10000) * (1 - drift * weeksAgo));
      return {
        capturedAt: new Date(now - weeksAgo * 7 * 24 * 60 * 60 * 1000).toISOString(),
        followers,
      };
    });

    return {
      ...base,
      followersHistory,
      audience: {
        topAgeRange: { value: "18-24", label: "ESTIMATED" },
        genderSplit: {
          value: { female: 58, male: 39, other: 3 },
          label: "ESTIMATED",
        },
        topCountry: { value: "India", label: "ESTIMATED" },
      },
      freshness: { capturedAt: new Date(now).toISOString() },
    };
  }
}

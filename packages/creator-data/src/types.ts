export type Platform = "INSTAGRAM" | "YOUTUBE" | "TIKTOK";
export type DataLabel = "VERIFIED" | "ESTIMATED" | "USER_SUBMITTED" | "UNAVAILABLE";

export interface LabelledValue<T> {
  value: T | null;
  label: DataLabel;
}

export interface CreatorSearchFilters {
  platform?: Platform;
  niche?: string;
  location?: string;
  language?: string;
  minFollowers?: number;
  maxFollowers?: number;
  minEngagementRate?: number;
  limit?: number;
}

export interface CreatorSearchResult {
  handle: string;
  platform: Platform;
  displayName: string;
  niche: string | null;
  location: string | null;
  followers: LabelledValue<number>;
  engagementRate: LabelledValue<number>;
}

export interface CreatorProfile extends CreatorSearchResult {
  followersHistory: Array<{ capturedAt: string; followers: number }>;
  audience: {
    topAgeRange: LabelledValue<string>;
    genderSplit: LabelledValue<{ female: number; male: number; other: number }>;
    topCountry: LabelledValue<string>;
  };
  freshness: { capturedAt: string };
}

/**
 * Every external creator-data source implements this interface. Product code (discovery,
 * analytics, authenticity scoring) calls only this — never a vendor SDK directly — so a
 * provider swap (mock -> direct API -> aggregator) is a config change, not a rewrite.
 * See the PRD & Technical Architecture doc, "API and integration architecture".
 */
export interface CreatorDataProvider {
  readonly name: string;
  searchCreators(filters: CreatorSearchFilters): Promise<CreatorSearchResult[]>;
  getCreatorProfile(handle: string, platform: Platform): Promise<CreatorProfile | null>;
}

export interface ShortlistSuggestion {
  niches: string[];
  suggestedFilters: {
    platform?: "INSTAGRAM" | "YOUTUBE" | "TIKTOK";
    minFollowers?: number;
    maxFollowers?: number;
  };
  rationale: string;
}

export interface AIProvider {
  readonly name: string;
  suggestShortlist(brief: string): Promise<ShortlistSuggestion>;
}

const NICHE_KEYWORDS: Record<string, string[]> = {
  beauty: ["beauty", "makeup", "skincare", "cosmetic"],
  fitness: ["fitness", "gym", "workout", "yoga", "health"],
  tech: ["tech", "gadget", "software", "app", "startup"],
  food: ["food", "recipe", "restaurant", "cooking", "chef"],
  fashion: ["fashion", "style", "outfit", "clothing", "apparel"],
  travel: ["travel", "trip", "destination", "vacation", "hotel"],
  gaming: ["gaming", "game", "esports", "streamer"],
  finance: ["finance", "money", "investing", "fintech", "budget"],
};

/**
 * Deterministic keyword-matching "AI" — zero API cost, used when no real key is configured
 * or when CREATOR_DATA_PROVIDER-style mock mode is requested. Not a placeholder stub: it
 * genuinely parses the brief and returns real filters, just without an LLM.
 */
export class MockAIProvider implements AIProvider {
  readonly name = "mock";

  async suggestShortlist(brief: string): Promise<ShortlistSuggestion> {
    const lower = brief.toLowerCase();
    const niches = Object.entries(NICHE_KEYWORDS)
      .filter(([, keywords]) => keywords.some((k) => lower.includes(k)))
      .map(([niche]) => niche);

    const platform = lower.includes("youtube") ? "YOUTUBE" : lower.includes("tiktok") ? "TIKTOK" : "INSTAGRAM";

    const wantsMicro = /micro|small|nano|emerging/.test(lower);
    const wantsMacro = /macro|celebrity|large|mega/.test(lower);

    return {
      niches: niches.length ? niches : ["fashion", "beauty"], // reasonable fallback rather than an empty, unhelpful result
      suggestedFilters: {
        platform,
        minFollowers: wantsMicro ? 2000 : wantsMacro ? 200000 : undefined,
        maxFollowers: wantsMicro ? 50000 : undefined,
      },
      rationale: niches.length
        ? `Matched brief keywords to niche(s): ${niches.join(", ")}.`
        : "No strong niche keyword match — defaulting to broadly popular niches. Try a more specific brief for tighter results.",
    };
  }
}

interface AnthropicResponse {
  content?: Array<{ type: string; text?: string }>;
}

/** Real Anthropic-backed provider. Parses a brief into shortlist filters via Claude. */
export class AnthropicAIProvider implements AIProvider {
  readonly name = "anthropic";

  constructor(private readonly apiKey = process.env.ANTHROPIC_API_KEY ?? "") {}

  async suggestShortlist(brief: string): Promise<ShortlistSuggestion> {
    if (!this.apiKey) {
      throw new Error("ANTHROPIC_API_KEY is not configured. See .env.example.");
    }

    const res = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "x-api-key": this.apiKey,
        "anthropic-version": "2023-06-01",
        "content-type": "application/json",
      },
      body: JSON.stringify({
        model: "claude-sonnet-5",
        max_tokens: 400,
        messages: [
          {
            role: "user",
            content: `A brand gave this influencer-marketing campaign brief: """${brief}"""\n\nRespond with ONLY valid JSON matching this shape, no prose: {"niches": string[], "suggestedFilters": {"platform": "INSTAGRAM"|"YOUTUBE"|"TIKTOK", "minFollowers": number|null, "maxFollowers": number|null}, "rationale": string}`,
          },
        ],
      }),
    });

    if (!res.ok) {
      throw new Error(`Anthropic API error (${res.status}): ${await res.text()}`);
    }

    const data = (await res.json()) as AnthropicResponse;
    const text = data.content?.find((b) => b.type === "text")?.text ?? "{}";
    return JSON.parse(text) as ShortlistSuggestion;
  }
}

/** Real OpenAI-backed provider — the cheaper fallback tier referenced in the pricing doc's AI cost-routing plan. */
export class OpenAIAIProvider implements AIProvider {
  readonly name = "openai";

  constructor(private readonly apiKey = process.env.OPENAI_API_KEY ?? "") {}

  async suggestShortlist(brief: string): Promise<ShortlistSuggestion> {
    if (!this.apiKey) {
      throw new Error("OPENAI_API_KEY is not configured. See .env.example.");
    }

    const res = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: { Authorization: `Bearer ${this.apiKey}`, "content-type": "application/json" },
      body: JSON.stringify({
        model: "gpt-4o-mini",
        response_format: { type: "json_object" },
        messages: [
          {
            role: "user",
            content: `A brand gave this influencer-marketing campaign brief: """${brief}"""\n\nRespond with ONLY valid JSON: {"niches": string[], "suggestedFilters": {"platform": "INSTAGRAM"|"YOUTUBE"|"TIKTOK", "minFollowers": number|null, "maxFollowers": number|null}, "rationale": string}`,
          },
        ],
      }),
    });

    if (!res.ok) {
      throw new Error(`OpenAI API error (${res.status}): ${await res.text()}`);
    }

    const data = (await res.json()) as { choices?: Array<{ message?: { content?: string } }> };
    const text = data.choices?.[0]?.message?.content ?? "{}";
    return JSON.parse(text) as ShortlistSuggestion;
  }
}

/**
 * Picks the provider by AI_PROVIDER_MODE env var ("mock" default | "anthropic" | "openai"),
 * so the cost-tiered routing described in the Research & Strategy doc is a config change.
 */
export function getAIProvider(): AIProvider {
  const mode = process.env.AI_PROVIDER_MODE ?? "mock";
  if (mode === "anthropic") return new AnthropicAIProvider();
  if (mode === "openai") return new OpenAIAIProvider();
  return new MockAIProvider();
}

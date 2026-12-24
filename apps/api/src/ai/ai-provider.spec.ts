import { MockAIProvider } from "./ai-provider";

describe("MockAIProvider", () => {
  const provider = new MockAIProvider();

  it("matches niche keywords in the brief", async () => {
    const result = await provider.suggestShortlist("We want fitness and gym influencers for a protein shake launch.");
    expect(result.niches).toContain("fitness");
  });

  it("detects the YouTube platform preference", async () => {
    const result = await provider.suggestShortlist("Looking for YouTube reviewers for our new gadget.");
    expect(result.suggestedFilters.platform).toBe("YOUTUBE");
    expect(result.niches).toContain("tech");
  });

  it("defaults to Instagram when no platform is mentioned", async () => {
    const result = await provider.suggestShortlist("Need beauty creators for a skincare line.");
    expect(result.suggestedFilters.platform).toBe("INSTAGRAM");
  });

  it("sets a follower ceiling when the brief asks for micro-influencers", async () => {
    const result = await provider.suggestShortlist("Looking for micro-influencers in travel.");
    expect(result.suggestedFilters.maxFollowers).toBeDefined();
    expect(result.suggestedFilters.minFollowers).toBeLessThan(result.suggestedFilters.maxFollowers!);
  });

  it("falls back to a non-empty niche list when nothing matches", async () => {
    const result = await provider.suggestShortlist("asdkjasdkj random words xyz");
    expect(result.niches.length).toBeGreaterThan(0);
  });
});

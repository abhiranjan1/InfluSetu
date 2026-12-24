import { MockCreatorDataProvider } from "./mock";

describe("MockCreatorDataProvider", () => {
  const provider = new MockCreatorDataProvider();

  it("returns deterministic results for the same filters", async () => {
    const a = await provider.searchCreators({ platform: "INSTAGRAM", limit: 5 });
    const b = await provider.searchCreators({ platform: "INSTAGRAM", limit: 5 });
    expect(a).toEqual(b);
  });

  it("respects the limit", async () => {
    const results = await provider.searchCreators({ limit: 3 });
    expect(results.length).toBeLessThanOrEqual(3);
  });

  it("filters by minFollowers", async () => {
    const results = await provider.searchCreators({ minFollowers: 400000, limit: 15 });
    for (const r of results) {
      expect(r.followers.value ?? 0).toBeGreaterThanOrEqual(400000);
    }
  });

  it("returns a profile with a followers history for any handle", async () => {
    const profile = await provider.getCreatorProfile("some.handle", "INSTAGRAM");
    expect(profile).not.toBeNull();
    expect(profile?.followersHistory.length).toBe(6);
  });
});

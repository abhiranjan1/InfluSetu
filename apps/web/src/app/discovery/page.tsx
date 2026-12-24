"use client";

import { useState } from "react";
import Link from "next/link";
import { RequireAuth } from "@/components/require-auth";
import { DashboardShell } from "@/components/dashboard-shell";
import { authedGet, ApiError } from "@/lib/api";

interface SearchResult {
  handle: string;
  platform: string;
  displayName: string;
  niche: string | null;
  location: string | null;
  followers: { value: number | null; label: string };
  engagementRate: { value: number | null; label: string };
}

interface SearchResponse {
  provider: string;
  count: number;
  results: SearchResult[];
}

export default function DiscoveryPage() {
  return (
    <RequireAuth>
      {(user) => (
        <DashboardShell role={user.role}>
          <DiscoverySearch />
        </DashboardShell>
      )}
    </RequireAuth>
  );
}

function DiscoverySearch() {
  const [platform, setPlatform] = useState("INSTAGRAM");
  const [niche, setNiche] = useState("");
  const [minFollowers, setMinFollowers] = useState("");
  const [maxFollowers, setMaxFollowers] = useState("");
  const [response, setResponse] = useState<SearchResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams({ platform, limit: "15" });
      if (niche) params.set("niche", niche);
      if (minFollowers) params.set("minFollowers", minFollowers);
      if (maxFollowers) params.set("maxFollowers", maxFollowers);
      const res = await authedGet<SearchResponse>(`/discovery/search?${params.toString()}`);
      setResponse(res);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Search failed. Is the API running?");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="mx-auto max-w-4xl space-y-6 p-8">
      <header>
        <h1 className="text-2xl font-semibold">Creator Discovery</h1>
        <p className="mt-1 text-sm text-neutral-600">
          Uses the active CreatorDataProvider — realistic mock data by default, until real Instagram/YouTube keys are set.
        </p>
      </header>

      <form onSubmit={handleSearch} className="flex flex-wrap items-end gap-3 rounded-lg border border-neutral-200 p-4">
        <label className="flex flex-col text-xs font-medium text-neutral-600">
          Platform
          <select value={platform} onChange={(e) => setPlatform(e.target.value)} className="mt-1 rounded-md border border-neutral-300 px-2 py-1.5 text-sm text-black">
            <option value="INSTAGRAM">Instagram</option>
            <option value="YOUTUBE">YouTube</option>
            <option value="TIKTOK">TikTok</option>
          </select>
        </label>
        <label className="flex flex-col text-xs font-medium text-neutral-600">
          Niche
          <input value={niche} onChange={(e) => setNiche(e.target.value)} placeholder="beauty, fitness..." className="mt-1 rounded-md border border-neutral-300 px-2 py-1.5 text-sm text-black" />
        </label>
        <label className="flex flex-col text-xs font-medium text-neutral-600">
          Min followers
          <input type="number" value={minFollowers} onChange={(e) => setMinFollowers(e.target.value)} className="mt-1 w-32 rounded-md border border-neutral-300 px-2 py-1.5 text-sm text-black" />
        </label>
        <label className="flex flex-col text-xs font-medium text-neutral-600">
          Max followers
          <input type="number" value={maxFollowers} onChange={(e) => setMaxFollowers(e.target.value)} className="mt-1 w-32 rounded-md border border-neutral-300 px-2 py-1.5 text-sm text-black" />
        </label>
        <button type="submit" disabled={loading} className="rounded-md bg-black px-4 py-2 text-sm font-medium text-white disabled:opacity-50">
          {loading ? "Searching..." : "Search"}
        </button>
      </form>

      {error && <p className="text-sm text-red-600">{error}</p>}

      {response && (
        <div>
          <p className="mb-2 text-xs text-neutral-500">
            {response.count} result(s) from provider &quot;{response.provider}&quot;
          </p>
          <table className="w-full border-collapse text-sm">
            <thead>
              <tr className="border-b border-neutral-200 text-left text-xs text-neutral-500">
                <th className="py-2 pr-4">Creator</th>
                <th className="py-2 pr-4">Niche</th>
                <th className="py-2 pr-4">Location</th>
                <th className="py-2 pr-4">Followers</th>
                <th className="py-2 pr-4">Engagement</th>
              </tr>
            </thead>
            <tbody>
              {response.results.map((r) => (
                <tr key={r.handle} className="border-b border-neutral-100">
                  <td className="py-2 pr-4">
                    <Link href={`/creators/${r.platform}/${r.handle}`} className="font-medium underline">
                      {r.displayName}
                    </Link>
                    <span className="ml-1 text-xs text-neutral-400">@{r.handle}</span>
                  </td>
                  <td className="py-2 pr-4 capitalize">{r.niche ?? "—"}</td>
                  <td className="py-2 pr-4">{r.location ?? "—"}</td>
                  <td className="py-2 pr-4">{r.followers.value?.toLocaleString() ?? "—"}</td>
                  <td className="py-2 pr-4">{r.engagementRate.value != null ? `${r.engagementRate.value}%` : "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </main>
  );
}

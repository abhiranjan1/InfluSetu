"use client";

import { useState } from "react";
import { RequireAuth } from "@/components/require-auth";
import { DashboardShell } from "@/components/dashboard-shell";
import { authedPost, ApiError } from "@/lib/api";

interface ShortlistSuggestionResponse {
  provider: string;
  creditsSpent: number;
  niches: string[];
  suggestedFilters: {
    platform?: string;
    minFollowers?: number;
    maxFollowers?: number;
  };
  rationale: string;
}

export default function AiAgentPage() {
  return (
    <RequireAuth>
      {(user) => (
        <DashboardShell role={user.role}>
          <AiAgent />
        </DashboardShell>
      )}
    </RequireAuth>
  );
}

function AiAgent() {
  const [brief, setBrief] = useState("");
  const [result, setResult] = useState<ShortlistSuggestionResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setResult(null);
    try {
      const res = await authedPost<ShortlistSuggestionResponse>("/ai/shortlist-suggestion", { brief });
      setResult(res);
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : "Could not reach the AI agent. Is the API running?",
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="mx-auto max-w-2xl space-y-6 p-8">
      <header>
        <h1 className="text-2xl font-semibold">AI Shortlist Agent</h1>
        <p className="mt-1 text-sm text-neutral-600">
          Describe your campaign brief and get a suggested niche, platform, and follower range to search for.
          Runs on the mock reasoning engine by default (no API key needed); switches to real Claude/OpenAI once
          <code className="mx-1 rounded bg-neutral-100 px-1">AI_PROVIDER_MODE</code> and a key are set.
        </p>
      </header>

      <form onSubmit={handleSubmit} className="space-y-3">
        <textarea
          required
          minLength={10}
          value={brief}
          onChange={(e) => setBrief(e.target.value)}
          rows={5}
          placeholder="e.g. Launching a protein shake for Gen Z gym-goers, budget ₹5L, looking for micro-influencers on Instagram."
          className="w-full rounded-md border border-neutral-300 p-3 text-sm text-black"
        />
        <button type="submit" disabled={loading} className="rounded-md bg-black px-4 py-2 text-sm font-medium text-white disabled:opacity-50">
          {loading ? "Thinking..." : "Get Suggestion (spends credits)"}
        </button>
      </form>

      {error && <p className="text-sm text-red-600">{error}</p>}

      {result && (
        <div className="rounded-lg border border-neutral-200 p-6 text-sm">
          <p className="text-xs text-neutral-500">
            Provider: {result.provider} · Credits spent: {result.creditsSpent}
          </p>
          <div className="mt-3">
            <p className="font-medium">Suggested niches</p>
            <p className="mt-1 capitalize">{result.niches.join(", ")}</p>
          </div>
          <div className="mt-3">
            <p className="font-medium">Suggested filters</p>
            <ul className="mt-1 list-disc pl-5">
              <li>Platform: {result.suggestedFilters.platform ?? "any"}</li>
              <li>Min followers: {result.suggestedFilters.minFollowers?.toLocaleString() ?? "no floor"}</li>
              <li>Max followers: {result.suggestedFilters.maxFollowers?.toLocaleString() ?? "no ceiling"}</li>
            </ul>
          </div>
          <div className="mt-3">
            <p className="font-medium">Rationale</p>
            <p className="mt-1 text-neutral-600">{result.rationale}</p>
          </div>
        </div>
      )}
    </main>
  );
}

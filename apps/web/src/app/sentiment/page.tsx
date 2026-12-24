"use client";

import { useState } from "react";
import { RequireAuth } from "@/components/require-auth";
import { DashboardShell } from "@/components/dashboard-shell";
import { authedPost, ApiError } from "@/lib/api";

type SentimentLabel = "positive" | "negative" | "neutral";

interface TextSentiment {
  text: string;
  score: number;
  label: SentimentLabel;
  matchedWords: Array<{ word: string; polarity: "positive" | "negative"; negated: boolean }>;
}

interface SentimentBreakdown {
  overallScore: number;
  overallLabel: SentimentLabel;
  positiveCount: number;
  negativeCount: number;
  neutralCount: number;
  perText: TextSentiment[];
}

const LABEL_COLOR: Record<SentimentLabel, string> = {
  positive: "text-green-700 bg-green-50",
  negative: "text-red-700 bg-red-50",
  neutral: "text-neutral-600 bg-neutral-100",
};

export default function SentimentPage() {
  return (
    <RequireAuth>
      {(user) => (
        <DashboardShell role={user.role}>
          <SentimentAnalyzer />
        </DashboardShell>
      )}
    </RequireAuth>
  );
}

function SentimentAnalyzer() {
  const [raw, setRaw] = useState(
    "This creator's content is mast, loved the last reel!\nBakwas sponsorship, felt very fake.\nPosted on Tuesday.",
  );
  const [result, setResult] = useState<SentimentBreakdown | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const texts = raw
      .split("\n")
      .map((t) => t.trim())
      .filter(Boolean);
    if (texts.length === 0) {
      setError("Paste at least one comment, one per line.");
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await authedPost<SentimentBreakdown>("/sentiment/analyze", { texts });
      setResult(res);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not analyze comments.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="mx-auto max-w-3xl space-y-8 p-8">
      <header>
        <h1 className="text-2xl font-semibold">Sentiment Analysis</h1>
        <p className="mt-1 text-sm text-neutral-600">
          Paste creator-post comments (one per line) to get a deterministic, explainable sentiment breakdown. English and
          Hinglish words (mast, zabardast, bakwas, ganda, etc.) are both recognized — this is lexicon-based scoring, not a
          black-box model, so every match is traceable to the words that drove it.
        </p>
      </header>

      <form onSubmit={handleSubmit} className="space-y-3">
        <textarea
          value={raw}
          onChange={(e) => setRaw(e.target.value)}
          rows={6}
          className="w-full rounded-md border border-neutral-300 p-3 text-sm text-black"
          placeholder={"One comment per line..."}
        />
        <button
          type="submit"
          disabled={loading}
          className="rounded-md bg-black px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
        >
          {loading ? "Analyzing..." : "Analyze"}
        </button>
      </form>

      {error && <p className="text-sm text-red-600">{error}</p>}

      {result && (
        <section className="space-y-4">
          <div className="flex items-center gap-4 rounded-lg border border-neutral-200 p-4">
            <div>
              <p className="text-2xl font-semibold">{result.overallScore.toFixed(2)}</p>
              <p className={`inline-block rounded-full px-2 py-0.5 text-xs font-medium capitalize ${LABEL_COLOR[result.overallLabel]}`}>
                {result.overallLabel}
              </p>
            </div>
            <div className="flex gap-4 text-sm text-neutral-600">
              <span>👍 {result.positiveCount} positive</span>
              <span>👎 {result.negativeCount} negative</span>
              <span>😐 {result.neutralCount} neutral</span>
            </div>
          </div>

          <ul className="divide-y divide-neutral-100 rounded-lg border border-neutral-200">
            {result.perText.map((t, i) => (
              <li key={i} className="p-4">
                <div className="flex items-start justify-between gap-3">
                  <p className="text-sm">{t.text}</p>
                  <span className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-medium capitalize ${LABEL_COLOR[t.label]}`}>
                    {t.label} ({t.score.toFixed(2)})
                  </span>
                </div>
                {t.matchedWords.length > 0 && (
                  <p className="mt-1 text-xs text-neutral-500">
                    Matched:{" "}
                    {t.matchedWords
                      .map((m) => `${m.negated ? "not " : ""}${m.word} (${m.polarity})`)
                      .join(", ")}
                  </p>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}
    </main>
  );
}

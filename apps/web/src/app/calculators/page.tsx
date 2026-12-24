"use client";

import { useState } from "react";
import { apiPost } from "@/lib/api";

interface EngagementResult {
  engagementRate: number;
  tier: string;
  note: string;
}

interface AuthenticityResult {
  score: number;
  signals: Array<{ name: string; impact: string; detail: string }>;
  disclaimer: string;
}

interface PaidVsOrganicResult {
  organic: { reach: number; engagements: number; engagementRate: number };
  paid: { reach: number; engagements: number; engagementRate: number; spend: number; costPerEngagement: number | null; costPerThousandReach: number | null };
  reachLiftPercent: number | null;
  engagementRateDeltaPoints: number;
  verdict: string;
}

export default function CalculatorsPage() {
  return (
    <main className="mx-auto max-w-2xl space-y-12 p-8">
      <header>
        <h1 className="text-2xl font-semibold">Free Creator Calculators</h1>
        <p className="mt-1 text-sm text-neutral-600">
          No login needed. These free tools use the same scoring engine as the full InfluSetu platform.
        </p>
      </header>
      <EngagementRateCalculator />
      <FakeFollowerChecker />
      <PaidVsOrganicCalculator />
    </main>
  );
}

function EngagementRateCalculator() {
  const [followers, setFollowers] = useState("10000");
  const [avgLikes, setAvgLikes] = useState("400");
  const [avgComments, setAvgComments] = useState("50");
  const [result, setResult] = useState<EngagementResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await apiPost<EngagementResult>("/calculators/engagement-rate", {
        followers: Number(followers),
        avgLikes: Number(avgLikes),
        avgComments: Number(avgComments),
      });
      setResult(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="rounded-lg border border-neutral-200 p-6">
      <h2 className="text-lg font-medium">Engagement Rate Calculator</h2>
      <form onSubmit={handleSubmit} className="mt-4 grid grid-cols-3 gap-3">
        <Field label="Followers" value={followers} onChange={setFollowers} />
        <Field label="Avg. Likes" value={avgLikes} onChange={setAvgLikes} />
        <Field label="Avg. Comments" value={avgComments} onChange={setAvgComments} />
        <button
          type="submit"
          disabled={loading}
          className="col-span-3 mt-2 rounded-md bg-black px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
        >
          {loading ? "Calculating..." : "Calculate"}
        </button>
      </form>
      {error && <p className="mt-3 text-sm text-red-600">{error}</p>}
      {result && (
        <div className="mt-4 rounded-md bg-neutral-50 p-4 text-sm">
          <p className="text-2xl font-semibold">{result.engagementRate}%</p>
          <p className="font-medium capitalize">{result.tier}</p>
          <p className="mt-1 text-neutral-600">{result.note}</p>
        </div>
      )}
    </section>
  );
}

function FakeFollowerChecker() {
  const [followers, setFollowers] = useState("50000");
  const [avgLikes, setAvgLikes] = useState("2000");
  const [avgComments, setAvgComments] = useState("60");
  const [result, setResult] = useState<AuthenticityResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await apiPost<AuthenticityResult>("/calculators/fake-follower-check", {
        followers: Number(followers),
        avgLikes: Number(avgLikes),
        avgComments: Number(avgComments),
      });
      setResult(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="rounded-lg border border-neutral-200 p-6">
      <h2 className="text-lg font-medium">Fake Follower / Authenticity Risk Checker</h2>
      <form onSubmit={handleSubmit} className="mt-4 grid grid-cols-3 gap-3">
        <Field label="Followers" value={followers} onChange={setFollowers} />
        <Field label="Avg. Likes" value={avgLikes} onChange={setAvgLikes} />
        <Field label="Avg. Comments" value={avgComments} onChange={setAvgComments} />
        <button
          type="submit"
          disabled={loading}
          className="col-span-3 mt-2 rounded-md bg-black px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
        >
          {loading ? "Checking..." : "Check Authenticity"}
        </button>
      </form>
      {error && <p className="mt-3 text-sm text-red-600">{error}</p>}
      {result && (
        <div className="mt-4 rounded-md bg-neutral-50 p-4 text-sm">
          <p className="text-2xl font-semibold">{result.score} / 100</p>
          <ul className="mt-2 space-y-1">
            {result.signals.map((s) => (
              <li key={s.name} className={s.impact === "negative" ? "text-red-700" : s.impact === "positive" ? "text-green-700" : "text-neutral-600"}>
                <span className="font-medium">{s.name}:</span> {s.detail}
              </li>
            ))}
          </ul>
          <p className="mt-3 text-xs italic text-neutral-500">{result.disclaimer}</p>
        </div>
      )}
    </section>
  );
}

function PaidVsOrganicCalculator() {
  const [organicReach, setOrganicReach] = useState("20000");
  const [organicEngagements, setOrganicEngagements] = useState("600");
  const [paidReach, setPaidReach] = useState("40000");
  const [paidEngagements, setPaidEngagements] = useState("2000");
  const [paidSpend, setPaidSpend] = useState("10000");
  const [result, setResult] = useState<PaidVsOrganicResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await apiPost<PaidVsOrganicResult>("/calculators/paid-vs-organic", {
        organicReach: Number(organicReach),
        organicEngagements: Number(organicEngagements),
        paidReach: Number(paidReach),
        paidEngagements: Number(paidEngagements),
        paidSpend: Number(paidSpend),
      });
      setResult(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="rounded-lg border border-neutral-200 p-6">
      <h2 className="text-lg font-medium">Paid vs. Organic Performance</h2>
      <p className="mt-1 text-sm text-neutral-600">
        Compare a creator post&apos;s organic reach/engagement against a boosted (paid) version of the same post.
      </p>
      <form onSubmit={handleSubmit} className="mt-4 grid grid-cols-3 gap-3">
        <Field label="Organic Reach" value={organicReach} onChange={setOrganicReach} />
        <Field label="Organic Engagements" value={organicEngagements} onChange={setOrganicEngagements} />
        <div />
        <Field label="Paid Reach" value={paidReach} onChange={setPaidReach} />
        <Field label="Paid Engagements" value={paidEngagements} onChange={setPaidEngagements} />
        <Field label="Paid Spend (₹)" value={paidSpend} onChange={setPaidSpend} />
        <button
          type="submit"
          disabled={loading}
          className="col-span-3 mt-2 rounded-md bg-black px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
        >
          {loading ? "Calculating..." : "Compare"}
        </button>
      </form>
      {error && <p className="mt-3 text-sm text-red-600">{error}</p>}
      {result && (
        <div className="mt-4 grid grid-cols-2 gap-4 rounded-md bg-neutral-50 p-4 text-sm">
          <div>
            <p className="font-medium">Organic</p>
            <p className="text-neutral-600">Engagement rate: {result.organic.engagementRate}%</p>
          </div>
          <div>
            <p className="font-medium">Paid</p>
            <p className="text-neutral-600">Engagement rate: {result.paid.engagementRate}%</p>
            <p className="text-neutral-600">
              Cost / engagement: {result.paid.costPerEngagement != null ? `₹${result.paid.costPerEngagement}` : "—"}
            </p>
            <p className="text-neutral-600">
              Cost / 1,000 reach: {result.paid.costPerThousandReach != null ? `₹${result.paid.costPerThousandReach}` : "—"}
            </p>
          </div>
          <div className="col-span-2 border-t border-neutral-200 pt-3">
            <p className="text-neutral-600">
              Reach lift: {result.reachLiftPercent != null ? `${result.reachLiftPercent}%` : "n/a"} · Engagement-rate delta:{" "}
              {result.engagementRateDeltaPoints} pts
            </p>
            <p className="mt-1 font-medium">{result.verdict}</p>
          </div>
        </div>
      )}
    </section>
  );
}

function Field({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  return (
    <label className="col-span-1 flex flex-col text-xs font-medium text-neutral-600">
      {label}
      <input
        type="number"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="mt-1 rounded-md border border-neutral-300 px-2 py-1.5 text-sm text-black"
      />
    </label>
  );
}

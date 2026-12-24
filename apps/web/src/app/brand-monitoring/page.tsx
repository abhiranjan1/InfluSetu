"use client";

import { useEffect, useState } from "react";
import { RequireAuth } from "@/components/require-auth";
import { DashboardShell } from "@/components/dashboard-shell";
import { authedGet, authedPost, authedDelete, ApiError } from "@/lib/api";

interface CompetitorHandle {
  id: string;
  label: string;
  handle: string;
  platform: string;
}

interface ComparisonRow {
  id: string;
  label: string;
  handle: string;
  platform: string;
  followers: number | null;
  engagementRate: number | null;
  error?: string;
}

export default function BrandMonitoringPage() {
  return (
    <RequireAuth>
      {(user) => (
        <DashboardShell role={user.role}>
          <BrandMonitoring />
        </DashboardShell>
      )}
    </RequireAuth>
  );
}

function BrandMonitoring() {
  const [handles, setHandles] = useState<CompetitorHandle[]>([]);
  const [comparison, setComparison] = useState<ComparisonRow[] | null>(null);
  const [label, setLabel] = useState("");
  const [handle, setHandle] = useState("");
  const [platform, setPlatform] = useState("INSTAGRAM");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  async function loadHandles() {
    setLoading(true);
    setError(null);
    try {
      const rows = await authedGet<CompetitorHandle[]>("/brand-monitoring/handles");
      setHandles(rows);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not load tracked handles.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadHandles();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const row = await authedPost<CompetitorHandle>("/brand-monitoring/handles", { label, handle, platform });
      setHandles((prev) => [row, ...prev]);
      setLabel("");
      setHandle("");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not add handle.");
    } finally {
      setBusy(false);
    }
  }

  async function handleRemove(id: string) {
    setBusy(true);
    try {
      await authedDelete(`/brand-monitoring/handles/${id}`);
      setHandles((prev) => prev.filter((h) => h.id !== id));
      setComparison((prev) => (prev ? prev.filter((r) => r.id !== id) : prev));
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not remove handle.");
    } finally {
      setBusy(false);
    }
  }

  async function handleCompare() {
    setBusy(true);
    setError(null);
    try {
      const res = await authedGet<{ count: number; rows: ComparisonRow[] }>("/brand-monitoring/comparison");
      setComparison(res.rows);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not run comparison.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="mx-auto max-w-3xl space-y-8 p-8">
      <header>
        <h1 className="text-2xl font-semibold">Brand Monitoring</h1>
        <p className="mt-1 text-sm text-neutral-600">
          Track competitor or own-brand handles and pull a live side-by-side comparison using the same creator-data
          provider Discovery uses — no separate scraping pipeline, so it respects the same mock/direct mode.
        </p>
      </header>

      {error && <p className="text-sm text-red-600">{error}</p>}

      <section className="rounded-lg border border-neutral-200 p-6">
        <h2 className="text-lg font-medium">Add a handle to track</h2>
        <form onSubmit={handleAdd} className="mt-3 flex flex-wrap items-end gap-3">
          <label className="flex flex-col text-xs font-medium text-neutral-600">
            Label
            <input
              required
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              placeholder="e.g. Competitor A"
              className="mt-1 rounded-md border border-neutral-300 px-2 py-1.5 text-sm text-black"
            />
          </label>
          <label className="flex flex-col text-xs font-medium text-neutral-600">
            Handle
            <input
              required
              value={handle}
              onChange={(e) => setHandle(e.target.value)}
              placeholder="@handle"
              className="mt-1 rounded-md border border-neutral-300 px-2 py-1.5 text-sm text-black"
            />
          </label>
          <label className="flex flex-col text-xs font-medium text-neutral-600">
            Platform
            <select
              value={platform}
              onChange={(e) => setPlatform(e.target.value)}
              className="mt-1 rounded-md border border-neutral-300 px-2 py-1.5 text-sm text-black"
            >
              <option value="INSTAGRAM">Instagram</option>
              <option value="YOUTUBE">YouTube</option>
              <option value="TIKTOK">TikTok</option>
            </select>
          </label>
          <button disabled={busy} className="rounded-md bg-black px-4 py-2 text-sm font-medium text-white disabled:opacity-50">
            Add
          </button>
        </form>
      </section>

      <section>
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-medium">Tracked handles</h2>
          <button
            onClick={handleCompare}
            disabled={busy || handles.length === 0}
            className="rounded-md border border-neutral-300 px-3 py-1.5 text-sm font-medium disabled:opacity-50"
          >
            Run comparison
          </button>
        </div>
        {loading ? (
          <p className="mt-2 text-sm text-neutral-500">Loading...</p>
        ) : handles.length === 0 ? (
          <p className="mt-2 text-sm text-neutral-500">No handles tracked yet.</p>
        ) : (
          <ul className="mt-3 divide-y divide-neutral-100 rounded-lg border border-neutral-200">
            {handles.map((h) => {
              const row = comparison?.find((r) => r.id === h.id);
              return (
                <li key={h.id} className="flex items-center justify-between p-4 text-sm">
                  <div>
                    <p className="font-medium">
                      {h.label} <span className="font-normal text-neutral-500">· {h.handle} · {h.platform}</span>
                    </p>
                    {row &&
                      (row.error ? (
                        <p className="mt-1 text-xs text-red-600">{row.error}</p>
                      ) : (
                        <p className="mt-1 text-xs text-neutral-600">
                          {row.followers != null ? `${row.followers.toLocaleString()} followers` : "—"} ·{" "}
                          {row.engagementRate != null ? `${row.engagementRate}% engagement` : "—"}
                        </p>
                      ))}
                  </div>
                  <button onClick={() => handleRemove(h.id)} disabled={busy} className="text-xs text-neutral-500 hover:text-red-600">
                    Remove
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </main>
  );
}

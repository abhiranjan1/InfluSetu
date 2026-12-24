"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { apiGet, apiPost, authedPost, ApiError } from "@/lib/api";
import { getStoredUser } from "@/lib/auth";

interface Listing {
  id: string;
  title: string;
  description: string;
  niche: string | null;
  platform: string | null;
  budgetMin: number | null;
  budgetMax: number | null;
  status: string;
}

export default function MarketplacePage() {
  const [listings, setListings] = useState<Listing[]>([]);
  const [niche, setNiche] = useState("");
  const [platform, setPlatform] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [applyingTo, setApplyingTo] = useState<string | null>(null);

  async function load() {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      if (niche) params.set("niche", niche);
      if (platform) params.set("platform", platform);
      const qs = params.toString();
      const res = await apiGet<Listing[]>(`/marketplace/listings${qs ? `?${qs}` : ""}`);
      setListings(res);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not load listings. Is the API running?");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <main className="mx-auto max-w-3xl space-y-8 p-8">
      <header className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold">Marketplace</h1>
          <p className="mt-1 text-sm text-neutral-600">
            Brands and agencies post open collaboration briefs here; any creator can apply, with no InfluSetu account
            needed. (Agencies: manage your own listings from the <Link href="/marketplace/manage" className="underline">manage</Link> page.)
          </p>
        </div>
      </header>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          load();
        }}
        className="flex flex-wrap items-end gap-3"
      >
        <label className="flex flex-col text-xs font-medium text-neutral-600">
          Niche
          <input
            value={niche}
            onChange={(e) => setNiche(e.target.value)}
            placeholder="e.g. beauty"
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
            <option value="">Any</option>
            <option value="INSTAGRAM">Instagram</option>
            <option value="YOUTUBE">YouTube</option>
            <option value="TIKTOK">TikTok</option>
          </select>
        </label>
        <button className="rounded-md border border-neutral-300 px-3 py-1.5 text-sm font-medium">Filter</button>
      </form>

      {error && <p className="text-sm text-red-600">{error}</p>}
      {loading ? (
        <p className="text-sm text-neutral-500">Loading...</p>
      ) : listings.length === 0 ? (
        <p className="text-sm text-neutral-500">No open listings right now.</p>
      ) : (
        <ul className="space-y-4">
          {listings.map((l) => (
            <li key={l.id} className="rounded-lg border border-neutral-200 p-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="font-medium">{l.title}</p>
                  <p className="mt-1 text-sm text-neutral-600">{l.description}</p>
                  <p className="mt-2 text-xs text-neutral-500">
                    {[l.niche, l.platform].filter(Boolean).join(" · ")}
                    {l.budgetMin != null || l.budgetMax != null
                      ? ` · Budget ₹${l.budgetMin ?? "?"}–₹${l.budgetMax ?? "?"}`
                      : ""}
                  </p>
                </div>
                <button
                  onClick={() => setApplyingTo(applyingTo === l.id ? null : l.id)}
                  className="shrink-0 rounded-md bg-black px-3 py-1.5 text-sm font-medium text-white"
                >
                  {applyingTo === l.id ? "Cancel" : "Apply"}
                </button>
              </div>
              {applyingTo === l.id && <ApplyForm listingId={l.id} onDone={() => setApplyingTo(null)} />}
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}

function ApplyForm({ listingId, onDone }: { listingId: string; onDone: () => void }) {
  const [handle, setHandle] = useState("");
  const [platform, setPlatform] = useState("INSTAGRAM");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const user = getStoredUser();
      const body = { handle, platform, message: message || undefined };
      // Signed-in Influencer accounts get their application tracked in "my applications";
      // everyone else (the common case — most creators have no InfluSetu account) applies anonymously.
      if (user?.role === "INFLUENCER") {
        await authedPost(`/marketplace/listings/${listingId}/apply-as-user`, body);
      } else {
        await apiPost(`/marketplace/listings/${listingId}/apply`, body);
      }
      setDone(true);
      setTimeout(onDone, 1500);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not submit application.");
    } finally {
      setBusy(false);
    }
  }

  if (done) return <p className="mt-3 text-sm text-green-700">Application submitted!</p>;

  return (
    <form onSubmit={handleSubmit} className="mt-4 space-y-2 border-t border-neutral-100 pt-4">
      <div className="flex flex-wrap gap-3">
        <input
          required
          value={handle}
          onChange={(e) => setHandle(e.target.value)}
          placeholder="Your @handle"
          className="flex-1 rounded-md border border-neutral-300 px-2 py-1.5 text-sm text-black"
        />
        <select
          value={platform}
          onChange={(e) => setPlatform(e.target.value)}
          className="rounded-md border border-neutral-300 px-2 py-1.5 text-sm text-black"
        >
          <option value="INSTAGRAM">Instagram</option>
          <option value="YOUTUBE">YouTube</option>
          <option value="TIKTOK">TikTok</option>
        </select>
      </div>
      <textarea
        value={message}
        onChange={(e) => setMessage(e.target.value)}
        placeholder="Why you're a good fit (optional)"
        rows={2}
        className="w-full rounded-md border border-neutral-300 px-2 py-1.5 text-sm text-black"
      />
      {error && <p className="text-sm text-red-600">{error}</p>}
      <button disabled={busy} className="rounded-md bg-black px-3 py-1.5 text-sm font-medium text-white disabled:opacity-50">
        {busy ? "Submitting..." : "Submit application"}
      </button>
    </form>
  );
}

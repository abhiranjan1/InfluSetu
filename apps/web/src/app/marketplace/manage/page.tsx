"use client";

import { useEffect, useState } from "react";
import { RequireAuth } from "@/components/require-auth";
import { DashboardShell } from "@/components/dashboard-shell";
import { authedGet, authedPost, authedPatch, ApiError } from "@/lib/api";

interface Application {
  id: string;
  handle: string;
  platform: string;
  message: string | null;
  status: string;
}

interface Listing {
  id: string;
  title: string;
  description: string;
  niche: string | null;
  platform: string | null;
  budgetMin: number | null;
  budgetMax: number | null;
  status: string;
  applications: Application[];
}

export default function MarketplaceManagePage() {
  return (
    <RequireAuth>
      {(user) => (
        <DashboardShell role={user.role}>
          <MarketplaceManage />
        </DashboardShell>
      )}
    </RequireAuth>
  );
}

function MarketplaceManage() {
  const [listings, setListings] = useState<Listing[]>([]);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [niche, setNiche] = useState("");
  const [platform, setPlatform] = useState("");
  const [budgetMin, setBudgetMin] = useState("");
  const [budgetMax, setBudgetMax] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  async function load() {
    setLoading(true);
    setError(null);
    try {
      const res = await authedGet<Listing[]>("/marketplace/my-listings");
      setListings(res);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not load your listings.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await authedPost("/marketplace/listings", {
        title,
        description,
        niche: niche || undefined,
        platform: platform || undefined,
        budgetMin: budgetMin ? Number(budgetMin) : undefined,
        budgetMax: budgetMax ? Number(budgetMax) : undefined,
      });
      setTitle("");
      setDescription("");
      setNiche("");
      setPlatform("");
      setBudgetMin("");
      setBudgetMax("");
      await load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not create listing.");
    } finally {
      setBusy(false);
    }
  }

  async function handleToggleStatus(listing: Listing) {
    setBusy(true);
    try {
      await authedPatch(`/marketplace/listings/${listing.id}/status`, {
        status: listing.status === "OPEN" ? "CLOSED" : "OPEN",
      });
      await load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not update status.");
    } finally {
      setBusy(false);
    }
  }

  async function handleApplicationStatus(listingId: string, applicationId: string, status: "ACCEPTED" | "REJECTED") {
    setBusy(true);
    try {
      await authedPatch(`/marketplace/listings/${listingId}/applications/${applicationId}/status`, { status });
      await load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not update application.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="mx-auto max-w-3xl space-y-8 p-8">
      <header>
        <h1 className="text-2xl font-semibold">Marketplace — My Listings</h1>
        <p className="mt-1 text-sm text-neutral-600">Post a brief, review applications, and open/close listings.</p>
      </header>

      {error && <p className="text-sm text-red-600">{error}</p>}

      <section className="rounded-lg border border-neutral-200 p-6">
        <h2 className="text-lg font-medium">New listing</h2>
        <form onSubmit={handleCreate} className="mt-3 space-y-3">
          <input
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Title (e.g. Skincare launch — 5 reels)"
            className="w-full rounded-md border border-neutral-300 px-2 py-1.5 text-sm text-black"
          />
          <textarea
            required
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Describe the brief..."
            rows={3}
            className="w-full rounded-md border border-neutral-300 px-2 py-1.5 text-sm text-black"
          />
          <div className="flex flex-wrap gap-3">
            <input
              value={niche}
              onChange={(e) => setNiche(e.target.value)}
              placeholder="Niche"
              className="rounded-md border border-neutral-300 px-2 py-1.5 text-sm text-black"
            />
            <select
              value={platform}
              onChange={(e) => setPlatform(e.target.value)}
              className="rounded-md border border-neutral-300 px-2 py-1.5 text-sm text-black"
            >
              <option value="">Any platform</option>
              <option value="INSTAGRAM">Instagram</option>
              <option value="YOUTUBE">YouTube</option>
              <option value="TIKTOK">TikTok</option>
            </select>
            <input
              type="number"
              value={budgetMin}
              onChange={(e) => setBudgetMin(e.target.value)}
              placeholder="Budget min (₹)"
              className="w-32 rounded-md border border-neutral-300 px-2 py-1.5 text-sm text-black"
            />
            <input
              type="number"
              value={budgetMax}
              onChange={(e) => setBudgetMax(e.target.value)}
              placeholder="Budget max (₹)"
              className="w-32 rounded-md border border-neutral-300 px-2 py-1.5 text-sm text-black"
            />
          </div>
          <button disabled={busy} className="rounded-md bg-black px-4 py-2 text-sm font-medium text-white disabled:opacity-50">
            Post listing
          </button>
        </form>
      </section>

      <section>
        <h2 className="text-lg font-medium">Your listings</h2>
        {loading ? (
          <p className="mt-2 text-sm text-neutral-500">Loading...</p>
        ) : listings.length === 0 ? (
          <p className="mt-2 text-sm text-neutral-500">No listings yet.</p>
        ) : (
          <ul className="mt-3 space-y-4">
            {listings.map((l) => (
              <li key={l.id} className="rounded-lg border border-neutral-200 p-5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="font-medium">{l.title}</p>
                    <p className="mt-1 text-sm text-neutral-600">{l.description}</p>
                  </div>
                  <button
                    onClick={() => handleToggleStatus(l)}
                    disabled={busy}
                    className="shrink-0 rounded-full bg-neutral-100 px-3 py-1 text-xs font-medium capitalize text-neutral-700"
                  >
                    {l.status.toLowerCase()} — click to {l.status === "OPEN" ? "close" : "reopen"}
                  </button>
                </div>

                {l.applications.length === 0 ? (
                  <p className="mt-3 text-xs text-neutral-500">No applications yet.</p>
                ) : (
                  <ul className="mt-3 divide-y divide-neutral-100 border-t border-neutral-100 pt-3">
                    {l.applications.map((a) => (
                      <li key={a.id} className="flex items-center justify-between py-2 text-sm">
                        <div>
                          <p>
                            <span className="font-medium">{a.handle}</span> ({a.platform})
                          </p>
                          {a.message && <p className="mt-0.5 text-xs text-neutral-500">{a.message}</p>}
                        </div>
                        {a.status === "PENDING" ? (
                          <div className="flex gap-2">
                            <button
                              onClick={() => handleApplicationStatus(l.id, a.id, "ACCEPTED")}
                              disabled={busy}
                              className="rounded-md bg-green-600 px-2 py-1 text-xs font-medium text-white"
                            >
                              Accept
                            </button>
                            <button
                              onClick={() => handleApplicationStatus(l.id, a.id, "REJECTED")}
                              disabled={busy}
                              className="rounded-md bg-neutral-200 px-2 py-1 text-xs font-medium"
                            >
                              Reject
                            </button>
                          </div>
                        ) : (
                          <span className="text-xs font-medium capitalize text-neutral-500">{a.status.toLowerCase()}</span>
                        )}
                      </li>
                    ))}
                  </ul>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>
    </main>
  );
}

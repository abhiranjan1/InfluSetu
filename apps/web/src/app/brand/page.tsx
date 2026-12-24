"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { RequireAuth } from "@/components/require-auth";
import { DashboardShell } from "@/components/dashboard-shell";
import { authedGet, ApiError } from "@/lib/api";
import { useI18n } from "@/lib/i18n/provider";

interface Campaign {
  id: string;
  name: string;
  status: string;
  budget: number | null;
}

interface Subscription {
  plan: string;
  credits: number;
}

export default function BrandPage() {
  return <RequireAuth>{() => <BrandDashboard />}</RequireAuth>;
}

function BrandDashboard() {
  const { dictionary: t } = useI18n();
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [subscription, setSubscription] = useState<Subscription | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      setLoading(true);
      setError(null);
      try {
        const [camps, usage] = await Promise.all([
          authedGet<Campaign[]>("/campaigns"),
          authedGet<{ plan: string; credits: number }>("/billing/usage").catch(() => null),
        ]);
        setCampaigns(camps);
        if (usage) setSubscription(usage);
      } catch (err) {
        setError(err instanceof ApiError ? err.message : "Could not load your dashboard.");
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const active = campaigns.filter((c) => !["PUBLISHED", "REPORTED", "CANCELLED"].includes(c.status));
  const completed = campaigns.filter((c) => ["PUBLISHED", "REPORTED"].includes(c.status));

  return (
    <DashboardShell role="BRAND">
      <h1 className="text-xl font-semibold">{t.dashboard.brandTitle}</h1>
      <p className="mt-2 text-sm text-slate-600">{t.dashboard.brandSubtitle}</p>

      {error && <p className="mt-4 text-sm text-red-600">{error}</p>}
      {loading ? (
        <p className="mt-4 text-sm text-slate-500">Loading...</p>
      ) : (
        <div className="mt-6 grid grid-cols-3 gap-4">
          <div className="rounded-lg border border-slate-200 p-4">
            <p className="text-2xl font-semibold">{campaigns.length}</p>
            <p className="text-sm text-slate-500">Total campaigns</p>
          </div>
          <div className="rounded-lg border border-slate-200 p-4">
            <p className="text-2xl font-semibold">{active.length}</p>
            <p className="text-sm text-slate-500">In progress</p>
          </div>
          <div className="rounded-lg border border-slate-200 p-4">
            <p className="text-2xl font-semibold">{subscription?.credits ?? "—"}</p>
            <p className="text-sm text-slate-500">Discovery/AI credits ({subscription?.plan ?? "free"} plan)</p>
          </div>
        </div>
      )}

      <div className="mt-8 grid grid-cols-2 gap-4">
        <section>
          <h2 className="font-medium">Active campaigns</h2>
          {active.length === 0 ? (
            <p className="mt-2 text-sm text-slate-500">
              None yet — start one from <Link href="/campaigns" className="underline">Campaigns</Link>.
            </p>
          ) : (
            <ul className="mt-2 space-y-2">
              {active.map((c) => (
                <li key={c.id} className="rounded-md border border-slate-200 p-3 text-sm">
                  <Link href={`/campaigns/${c.id}`} className="font-medium underline">
                    {c.name}
                  </Link>
                  <span className="ml-2 text-xs capitalize text-slate-500">{c.status.replaceAll("_", " ").toLowerCase()}</span>
                </li>
              ))}
            </ul>
          )}
        </section>
        <section>
          <h2 className="font-medium">Completed / reported</h2>
          {completed.length === 0 ? (
            <p className="mt-2 text-sm text-slate-500">None yet.</p>
          ) : (
            <ul className="mt-2 space-y-2">
              {completed.map((c) => (
                <li key={c.id} className="rounded-md border border-slate-200 p-3 text-sm">
                  <Link href={`/campaigns/${c.id}`} className="font-medium underline">
                    {c.name}
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </DashboardShell>
  );
}

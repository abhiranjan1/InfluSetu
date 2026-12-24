"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { RequireAuth } from "@/components/require-auth";
import { DashboardShell } from "@/components/dashboard-shell";
import { authedGet, ApiError } from "@/lib/api";
import { useI18n } from "@/lib/i18n/provider";

interface MyApplication {
  id: string;
  handle: string;
  platform: string;
  status: string;
  createdAt: string;
  listing: { id: string; title: string; status: string };
}

export default function InfluencerPage() {
  return <RequireAuth>{() => <InfluencerDashboard />}</RequireAuth>;
}

function InfluencerDashboard() {
  const { dictionary: t } = useI18n();
  const [applications, setApplications] = useState<MyApplication[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      setLoading(true);
      setError(null);
      try {
        const res = await authedGet<MyApplication[]>("/marketplace/my-applications");
        setApplications(res);
      } catch (err) {
        setError(err instanceof ApiError ? err.message : "Could not load your applications.");
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const pending = applications.filter((a) => a.status === "PENDING");
  const accepted = applications.filter((a) => a.status === "ACCEPTED");
  const rejected = applications.filter((a) => a.status === "REJECTED");

  return (
    <DashboardShell role="INFLUENCER">
      <h1 className="text-xl font-semibold">{t.dashboard.influencerTitle}</h1>
      <p className="mt-2 text-sm text-slate-600">
        InfluSetu doesn&apos;t manage your profile data directly — agencies pull your public stats via Discovery when
        they run a campaign. What&apos;s yours here is your own Marketplace activity and the free tools.
      </p>

      <div className="mt-6 grid grid-cols-3 gap-4">
        <div className="rounded-lg border border-slate-200 p-4">
          <p className="text-2xl font-semibold">{pending.length}</p>
          <p className="text-sm text-slate-500">Pending applications</p>
        </div>
        <div className="rounded-lg border border-slate-200 p-4">
          <p className="text-2xl font-semibold">{accepted.length}</p>
          <p className="text-sm text-slate-500">Accepted</p>
        </div>
        <div className="rounded-lg border border-slate-200 p-4">
          <p className="text-2xl font-semibold">{rejected.length}</p>
          <p className="text-sm text-slate-500">Not selected</p>
        </div>
      </div>

      {error && <p className="mt-4 text-sm text-red-600">{error}</p>}

      <section className="mt-8">
        <div className="flex items-center justify-between">
          <h2 className="font-medium">Your applications</h2>
          <Link href="/marketplace" className="text-sm underline">
            Browse open listings →
          </Link>
        </div>
        {loading ? (
          <p className="mt-2 text-sm text-slate-500">Loading...</p>
        ) : applications.length === 0 ? (
          <p className="mt-2 text-sm text-slate-500">
            You haven&apos;t applied to anything yet. Head to the Marketplace to find collaborations.
          </p>
        ) : (
          <ul className="mt-3 divide-y divide-slate-100 rounded-lg border border-slate-200">
            {applications.map((a) => (
              <li key={a.id} className="flex items-center justify-between p-4 text-sm">
                <div>
                  <p className="font-medium">{a.listing.title}</p>
                  <p className="text-xs text-slate-500">
                    Applied as {a.handle} ({a.platform})
                  </p>
                </div>
                <span className="rounded-full bg-slate-100 px-2 py-1 text-xs font-medium capitalize text-slate-700">
                  {a.status.toLowerCase()}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </DashboardShell>
  );
}

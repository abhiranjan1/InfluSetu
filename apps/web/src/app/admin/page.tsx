"use client";

import { useEffect, useState } from "react";
import { RequireAuth } from "@/components/require-auth";
import { DashboardShell } from "@/components/dashboard-shell";
import { authedGet, ApiError } from "@/lib/api";
import { useI18n } from "@/lib/i18n/provider";

interface Overview {
  agencyCount: number;
  creatorCount: number;
  usersByRole: Array<{ role: string; count: number }>;
  campaignsByStatus: Array<{ status: string; count: number }>;
  subscriptionsByPlan: Array<{ plan: string; count: number }>;
  marketplace: { totalListings: number; openListings: number };
  competitorHandlesTracked: number;
  totalCreditsOutstanding: number;
}

interface AgencyRow {
  id: string;
  name: string;
  createdAt: string;
  subscription: { plan: string; credits: number } | null;
  users: Array<{ id: string; email: string; role: string }>;
  _count: { workspaces: number };
}

export default function AdminPage() {
  return <RequireAuth>{() => <AdminDashboard />}</RequireAuth>;
}

function AdminDashboard() {
  const { dictionary: t } = useI18n();
  const [overview, setOverview] = useState<Overview | null>(null);
  const [agencies, setAgencies] = useState<AgencyRow[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      setLoading(true);
      setError(null);
      try {
        const [ov, ag] = await Promise.all([
          authedGet<Overview>("/admin/overview"),
          authedGet<AgencyRow[]>("/admin/agencies?limit=10"),
        ]);
        setOverview(ov);
        setAgencies(ag);
      } catch (err) {
        setError(
          err instanceof ApiError
            ? err.status === 403
              ? "This account doesn't have Super Admin access."
              : err.message
            : "Could not load the admin overview.",
        );
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  return (
    <DashboardShell role="SUPER_ADMIN">
      <h1 className="text-xl font-semibold">{t.dashboard.adminTitle}</h1>
      <p className="mt-2 text-sm text-slate-600">{t.dashboard.adminSubtitle}</p>

      {error && <p className="mt-4 text-sm text-red-600">{error}</p>}
      {loading && !overview ? (
        <p className="mt-4 text-sm text-slate-500">Loading...</p>
      ) : overview ? (
        <>
          <div className="mt-6 grid grid-cols-4 gap-4">
            <Stat label="Agencies / tenants" value={overview.agencyCount} />
            <Stat label="Creators in system" value={overview.creatorCount} />
            <Stat label="Marketplace listings" value={`${overview.marketplace.openListings} open / ${overview.marketplace.totalListings}`} />
            <Stat label="Competitor handles tracked" value={overview.competitorHandlesTracked} />
          </div>

          <div className="mt-8 grid grid-cols-3 gap-6">
            <BreakdownTable title="Users by role" rows={overview.usersByRole.map((r) => [r.role, r.count])} />
            <BreakdownTable
              title="Campaigns by status"
              rows={overview.campaignsByStatus.map((c) => [c.status.replaceAll("_", " ").toLowerCase(), c.count])}
            />
            <BreakdownTable title="Subscriptions by plan" rows={overview.subscriptionsByPlan.map((s) => [s.plan, s.count])} />
          </div>

          <section className="mt-8">
            <h2 className="font-medium">Recent agencies / tenants</h2>
            {agencies.length === 0 ? (
              <p className="mt-2 text-sm text-slate-500">None yet.</p>
            ) : (
              <table className="mt-3 w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
                    <th className="py-2">Name</th>
                    <th className="py-2">Plan</th>
                    <th className="py-2">Credits</th>
                    <th className="py-2">Seats</th>
                    <th className="py-2">Workspaces</th>
                    <th className="py-2">Created</th>
                  </tr>
                </thead>
                <tbody>
                  {agencies.map((a) => (
                    <tr key={a.id} className="border-b border-slate-100">
                      <td className="py-2">{a.name}</td>
                      <td className="py-2 capitalize">{a.subscription?.plan.toLowerCase().replaceAll("_", " ") ?? "—"}</td>
                      <td className="py-2">{a.subscription?.credits ?? "—"}</td>
                      <td className="py-2">{a.users.length}</td>
                      <td className="py-2">{a._count.workspaces}</td>
                      <td className="py-2">{new Date(a.createdAt).toLocaleDateString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </section>
        </>
      ) : null}
    </DashboardShell>
  );
}

function Stat({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="rounded-lg border border-slate-200 p-4">
      <p className="text-2xl font-semibold">{value}</p>
      <p className="text-sm text-slate-500">{label}</p>
    </div>
  );
}

function BreakdownTable({ title, rows }: { title: string; rows: Array<[string, number]> }) {
  return (
    <div>
      <h3 className="text-sm font-medium text-slate-700">{title}</h3>
      <ul className="mt-2 space-y-1 text-sm">
        {rows.length === 0 ? (
          <li className="text-slate-500">No data yet.</li>
        ) : (
          rows.map(([label, count]) => (
            <li key={label} className="flex justify-between border-b border-slate-100 py-1 capitalize">
              <span>{label.toLowerCase()}</span>
              <span className="font-medium">{count}</span>
            </li>
          ))
        )}
      </ul>
    </div>
  );
}

"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { RequireAuth } from "@/components/require-auth";
import { DashboardShell } from "@/components/dashboard-shell";
import { authedGet, authedPatch, authedPost, authedGetText, ApiError } from "@/lib/api";

const CAMPAIGN_NEXT_STATUSES: Record<string, string[]> = {
  DRAFT: ["INVITATION_SENT", "CANCELLED"],
  INVITATION_SENT: ["NEGOTIATION", "CANCELLED"],
  NEGOTIATION: ["CONFIRMED", "CANCELLED"],
  CONFIRMED: ["CONTENT_SUBMITTED", "CANCELLED"],
  CONTENT_SUBMITTED: ["CONTENT_APPROVED", "CANCELLED"],
  CONTENT_APPROVED: ["PUBLISHED", "CANCELLED"],
  PUBLISHED: ["REPORTED"],
  REPORTED: [],
  CANCELLED: [],
};

const CREATOR_NEXT_STATUSES: Record<string, string[]> = {
  INVITED: ["NEGOTIATING", "DECLINED"],
  NEGOTIATING: ["CONFIRMED", "DECLINED"],
  CONFIRMED: ["CONTENT_SUBMITTED", "DECLINED"],
  CONTENT_SUBMITTED: ["CONTENT_APPROVED"],
  CONTENT_APPROVED: ["PUBLISHED"],
  PUBLISHED: [],
  DECLINED: [],
};

interface CampaignCreator {
  id: string;
  status: string;
  agreedFee: number | null;
  creator: { handle: string; platform: string };
}

interface CampaignDetail {
  id: string;
  name: string;
  status: string;
  budget: number | null;
  goal: string | null;
  deadline: string | null;
  creators: CampaignCreator[];
}

export default function CampaignDetailPage() {
  return (
    <RequireAuth>
      {(user) => (
        <DashboardShell role={user.role}>
          <CampaignDetail />
        </DashboardShell>
      )}
    </RequireAuth>
  );
}

function CampaignDetail() {
  const params = useParams<{ id: string }>();
  const [campaign, setCampaign] = useState<CampaignDetail | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const [handle, setHandle] = useState("");
  const [platform, setPlatform] = useState("INSTAGRAM");
  const [agreedFee, setAgreedFee] = useState("");

  const [reportHtml, setReportHtml] = useState<string | null>(null);
  const [reportError, setReportError] = useState<string | null>(null);
  const [reportLoading, setReportLoading] = useState(false);

  async function load() {
    try {
      const res = await authedGet<CampaignDetail>(`/campaigns/${params.id}`);
      setCampaign(res);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not load campaign.");
    }
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params.id]);

  async function handleStatusChange(status: string) {
    setBusy(true);
    setError(null);
    try {
      await authedPatch(`/campaigns/${params.id}/status`, { status });
      await load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not update status.");
    } finally {
      setBusy(false);
    }
  }

  async function handleAssignCreator(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await authedPost(`/campaigns/${params.id}/creators`, {
        handle,
        platform,
        agreedFee: agreedFee ? Number(agreedFee) : undefined,
      });
      setHandle("");
      setAgreedFee("");
      await load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not assign creator.");
    } finally {
      setBusy(false);
    }
  }

  async function handleCreatorStatusChange(campaignCreatorId: string, status: string) {
    setBusy(true);
    setError(null);
    try {
      await authedPatch(`/campaigns/${params.id}/creators/${campaignCreatorId}/status`, { status });
      await load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not update creator status.");
    } finally {
      setBusy(false);
    }
  }

  async function handleGenerateReport() {
    setReportLoading(true);
    setReportError(null);
    try {
      const html = await authedGetText(`/reports/campaigns/${params.id}/white-label`);
      setReportHtml(html);
    } catch (err) {
      setReportError(
        err instanceof ApiError
          ? err.status === 403
            ? `${err.message} (white-label reports need the Agency Professional plan or higher)`
            : err.message
          : "Could not generate the report.",
      );
    } finally {
      setReportLoading(false);
    }
  }

  function handleDownloadReport() {
    if (!reportHtml) return;
    const blob = new Blob([reportHtml], { type: "text/html" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${campaign?.name ?? "campaign"}-report.html`;
    a.click();
    URL.revokeObjectURL(url);
  }

  if (error && !campaign) return <main className="p-8 text-sm text-red-600">{error}</main>;
  if (!campaign) return <main className="p-8 text-sm text-neutral-500">Loading...</main>;

  const nextStatuses = CAMPAIGN_NEXT_STATUSES[campaign.status] ?? [];

  return (
    <main className="mx-auto max-w-3xl space-y-8 p-8">
      <header>
        <h1 className="text-2xl font-semibold">{campaign.name}</h1>
        <p className="mt-1 text-sm text-neutral-500">
          Status: <span className="font-medium capitalize">{campaign.status.replaceAll("_", " ").toLowerCase()}</span>
          {campaign.budget != null && <span className="ml-3">Budget: ₹{campaign.budget.toLocaleString()}</span>}
          {campaign.goal && <span className="ml-3">Goal: {campaign.goal}</span>}
          {campaign.deadline && <span className="ml-3">Deadline: {new Date(campaign.deadline).toLocaleDateString()}</span>}
        </p>
      </header>

      {error && <p className="text-sm text-red-600">{error}</p>}

      <section className="flex flex-wrap gap-2">
        {nextStatuses.length === 0 && <p className="text-sm text-neutral-500">This campaign is in a terminal state.</p>}
        {nextStatuses.map((status) => (
          <button
            key={status}
            disabled={busy}
            onClick={() => handleStatusChange(status)}
            className="rounded-md border border-neutral-300 px-3 py-1.5 text-sm font-medium hover:bg-neutral-50 disabled:opacity-50"
          >
            Move to {status.replaceAll("_", " ").toLowerCase()}
          </button>
        ))}
      </section>

      <section className="rounded-lg border border-neutral-200 p-6">
        <h2 className="text-lg font-medium">Assign a creator</h2>
        <form onSubmit={handleAssignCreator} className="mt-3 flex flex-wrap items-end gap-3">
          <label className="flex flex-col text-xs font-medium text-neutral-600">
            Handle
            <input required value={handle} onChange={(e) => setHandle(e.target.value)} className="mt-1 rounded-md border border-neutral-300 px-2 py-1.5 text-sm text-black" />
          </label>
          <label className="flex flex-col text-xs font-medium text-neutral-600">
            Platform
            <select value={platform} onChange={(e) => setPlatform(e.target.value)} className="mt-1 rounded-md border border-neutral-300 px-2 py-1.5 text-sm text-black">
              <option value="INSTAGRAM">Instagram</option>
              <option value="YOUTUBE">YouTube</option>
              <option value="TIKTOK">TikTok</option>
            </select>
          </label>
          <label className="flex flex-col text-xs font-medium text-neutral-600">
            Agreed fee (₹)
            <input type="number" value={agreedFee} onChange={(e) => setAgreedFee(e.target.value)} className="mt-1 w-28 rounded-md border border-neutral-300 px-2 py-1.5 text-sm text-black" />
          </label>
          <button disabled={busy} className="rounded-md bg-black px-4 py-2 text-sm font-medium text-white disabled:opacity-50">
            Assign
          </button>
        </form>
      </section>

      <section>
        <h2 className="text-lg font-medium">Assigned creators</h2>
        {campaign.creators.length === 0 ? (
          <p className="mt-2 text-sm text-neutral-500">No creators assigned yet.</p>
        ) : (
          <ul className="mt-3 divide-y divide-neutral-100 rounded-lg border border-neutral-200">
            {campaign.creators.map((cc) => {
              const nextCreatorStatuses = CREATOR_NEXT_STATUSES[cc.status] ?? [];
              return (
                <li key={cc.id} className="flex items-center justify-between p-4">
                  <div>
                    <p className="font-medium">
                      @{cc.creator.handle} <span className="text-xs text-neutral-400">({cc.creator.platform})</span>
                    </p>
                    {cc.agreedFee != null && <p className="text-xs text-neutral-500">₹{cc.agreedFee.toLocaleString()}</p>}
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="rounded-full bg-neutral-100 px-2 py-1 text-xs font-medium capitalize text-neutral-700">
                      {cc.status.replaceAll("_", " ").toLowerCase()}
                    </span>
                    {nextCreatorStatuses.map((status) => (
                      <button
                        key={status}
                        disabled={busy}
                        onClick={() => handleCreatorStatusChange(cc.id, status)}
                        className="rounded-md border border-neutral-300 px-2 py-1 text-xs hover:bg-neutral-50 disabled:opacity-50"
                      >
                        {status.replaceAll("_", " ").toLowerCase()}
                      </button>
                    ))}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <section className="rounded-lg border border-neutral-200 p-6">
        <h2 className="text-lg font-medium">White-label report</h2>
        <p className="mt-1 text-sm text-neutral-600">
          Generates a client-ready HTML report branded with your own agency name (not InfluSetu). Requires the Agency
          Professional plan or higher.
        </p>
        <div className="mt-3 flex gap-2">
          <button
            onClick={handleGenerateReport}
            disabled={reportLoading}
            className="rounded-md bg-black px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
          >
            {reportLoading ? "Generating..." : "Generate report"}
          </button>
          {reportHtml && (
            <button onClick={handleDownloadReport} className="rounded-md border border-neutral-300 px-4 py-2 text-sm font-medium">
              Download .html
            </button>
          )}
        </div>
        {reportError && <p className="mt-3 text-sm text-red-600">{reportError}</p>}
        {reportHtml && (
          <iframe
            srcDoc={reportHtml}
            className="mt-4 h-96 w-full rounded-md border border-neutral-200"
            sandbox=""
            title="White-label report preview"
          />
        )}
      </section>
    </main>
  );
}

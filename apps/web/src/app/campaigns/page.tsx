"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { RequireAuth } from "@/components/require-auth";
import { DashboardShell } from "@/components/dashboard-shell";
import { authedGet, authedPost, ApiError } from "@/lib/api";

interface Workspace {
  id: string;
  name: string;
}

interface Campaign {
  id: string;
  name: string;
  status: string;
  budget: number | null;
  workspaceId: string;
}

export default function CampaignsPage() {
  return (
    <RequireAuth>
      {(user) => (
        <DashboardShell role={user.role}>
          <Campaigns />
        </DashboardShell>
      )}
    </RequireAuth>
  );
}

function Campaigns() {
  const [workspaces, setWorkspaces] = useState<Workspace[]>([]);
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const [newWorkspaceName, setNewWorkspaceName] = useState("");
  const [newCampaignName, setNewCampaignName] = useState("");
  const [newCampaignWorkspaceId, setNewCampaignWorkspaceId] = useState("");
  const [newCampaignBudget, setNewCampaignBudget] = useState("");
  const [newCampaignGoal, setNewCampaignGoal] = useState("");
  const [newCampaignDeadline, setNewCampaignDeadline] = useState("");
  const [busy, setBusy] = useState(false);

  async function loadAll() {
    setLoading(true);
    setError(null);
    try {
      const [ws, camps] = await Promise.all([
        authedGet<Workspace[]>("/workspaces"),
        authedGet<Campaign[]>("/campaigns"),
      ]);
      setWorkspaces(ws);
      setCampaigns(camps);
      if (ws.length > 0 && !newCampaignWorkspaceId) setNewCampaignWorkspaceId(ws[0].id);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not load campaigns. Is the API running?");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function handleCreateWorkspace(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const ws = await authedPost<Workspace>("/workspaces", { name: newWorkspaceName });
      setNewWorkspaceName("");
      setWorkspaces((prev) => [ws, ...prev]);
      setNewCampaignWorkspaceId(ws.id);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not create workspace.");
    } finally {
      setBusy(false);
    }
  }

  async function handleCreateCampaign(e: React.FormEvent) {
    e.preventDefault();
    if (!newCampaignWorkspaceId) {
      setError("Create a client workspace first.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const campaign = await authedPost<Campaign>("/campaigns", {
        workspaceId: newCampaignWorkspaceId,
        name: newCampaignName,
        budget: newCampaignBudget ? Number(newCampaignBudget) : undefined,
        goal: newCampaignGoal || undefined,
        deadline: newCampaignDeadline ? new Date(newCampaignDeadline).toISOString() : undefined,
      });
      setCampaigns((prev) => [campaign, ...prev]);
      setNewCampaignName("");
      setNewCampaignBudget("");
      setNewCampaignGoal("");
      setNewCampaignDeadline("");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not create campaign.");
    } finally {
      setBusy(false);
    }
  }

  if (loading) return <main className="p-8 text-sm text-neutral-500">Loading...</main>;

  return (
    <main className="mx-auto max-w-3xl space-y-8 p-8">
      <header>
        <h1 className="text-2xl font-semibold">Campaigns</h1>
      </header>

      {error && <p className="text-sm text-red-600">{error}</p>}

      {workspaces.length === 0 && (
        <section className="rounded-lg border border-neutral-200 p-6">
          <h2 className="text-lg font-medium">Create your first client workspace</h2>
          <p className="mt-1 text-sm text-neutral-600">Campaigns belong to a client workspace (e.g. one per brand you manage).</p>
          <form onSubmit={handleCreateWorkspace} className="mt-3 flex gap-2">
            <input
              required
              value={newWorkspaceName}
              onChange={(e) => setNewWorkspaceName(e.target.value)}
              placeholder="e.g. Acme Cosmetics"
              className="flex-1 rounded-md border border-neutral-300 px-3 py-2 text-sm text-black"
            />
            <button disabled={busy} className="rounded-md bg-black px-4 py-2 text-sm font-medium text-white disabled:opacity-50">
              Create
            </button>
          </form>
        </section>
      )}

      {workspaces.length > 0 && (
        <section className="rounded-lg border border-neutral-200 p-6">
          <h2 className="text-lg font-medium">New campaign</h2>
          <form onSubmit={handleCreateCampaign} className="mt-3 flex flex-wrap items-end gap-3">
            <label className="flex flex-col text-xs font-medium text-neutral-600">
              Workspace
              <select
                value={newCampaignWorkspaceId}
                onChange={(e) => setNewCampaignWorkspaceId(e.target.value)}
                className="mt-1 rounded-md border border-neutral-300 px-2 py-1.5 text-sm text-black"
              >
                {workspaces.map((ws) => (
                  <option key={ws.id} value={ws.id}>
                    {ws.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="flex flex-col text-xs font-medium text-neutral-600">
              Campaign name
              <input
                required
                value={newCampaignName}
                onChange={(e) => setNewCampaignName(e.target.value)}
                className="mt-1 rounded-md border border-neutral-300 px-2 py-1.5 text-sm text-black"
              />
            </label>
            <label className="flex flex-col text-xs font-medium text-neutral-600">
              Budget (₹)
              <input
                type="number"
                value={newCampaignBudget}
                onChange={(e) => setNewCampaignBudget(e.target.value)}
                className="mt-1 w-32 rounded-md border border-neutral-300 px-2 py-1.5 text-sm text-black"
              />
            </label>
            <label className="flex flex-col text-xs font-medium text-neutral-600">
              Goal (optional)
              <input
                value={newCampaignGoal}
                onChange={(e) => setNewCampaignGoal(e.target.value)}
                placeholder="e.g. Drive awareness"
                className="mt-1 w-44 rounded-md border border-neutral-300 px-2 py-1.5 text-sm text-black"
              />
            </label>
            <label className="flex flex-col text-xs font-medium text-neutral-600">
              Deadline (optional)
              <input
                type="date"
                value={newCampaignDeadline}
                onChange={(e) => setNewCampaignDeadline(e.target.value)}
                className="mt-1 rounded-md border border-neutral-300 px-2 py-1.5 text-sm text-black"
              />
            </label>
            <button disabled={busy} className="rounded-md bg-black px-4 py-2 text-sm font-medium text-white disabled:opacity-50">
              Create campaign
            </button>
          </form>
        </section>
      )}

      <section>
        <h2 className="text-lg font-medium">Your campaigns</h2>
        {campaigns.length === 0 ? (
          <p className="mt-2 text-sm text-neutral-500">No campaigns yet.</p>
        ) : (
          <ul className="mt-3 divide-y divide-neutral-100 rounded-lg border border-neutral-200">
            {campaigns.map((c) => (
              <li key={c.id} className="flex items-center justify-between p-4">
                <div>
                  <Link href={`/campaigns/${c.id}`} className="font-medium underline">
                    {c.name}
                  </Link>
                  {c.budget != null && <span className="ml-2 text-xs text-neutral-500">₹{c.budget.toLocaleString()}</span>}
                </div>
                <span className="rounded-full bg-neutral-100 px-2 py-1 text-xs font-medium capitalize text-neutral-700">
                  {c.status.replaceAll("_", " ").toLowerCase()}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </main>
  );
}

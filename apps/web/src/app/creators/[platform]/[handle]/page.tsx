"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { RequireAuth } from "@/components/require-auth";
import { DashboardShell } from "@/components/dashboard-shell";
import { authedGet, ApiError } from "@/lib/api";

interface ProfileResponse {
  provider: string;
  profile: {
    handle: string;
    platform: string;
    displayName: string;
    niche: string | null;
    location: string | null;
    followers: { value: number | null; label: string };
    engagementRate: { value: number | null; label: string };
    followersHistory: Array<{ capturedAt: string; followers: number }>;
    audience: {
      topAgeRange: { value: string | null; label: string };
      genderSplit: { value: { female: number; male: number; other: number } | null; label: string };
      topCountry: { value: string | null; label: string };
    };
  };
  authenticity: {
    score: number;
    signals: Array<{ name: string; impact: string; detail: string }>;
  };
}

export default function CreatorProfilePage() {
  return (
    <RequireAuth>
      {(user) => (
        <DashboardShell role={user.role}>
          <CreatorProfile />
        </DashboardShell>
      )}
    </RequireAuth>
  );
}

function CreatorProfile() {
  const params = useParams<{ platform: string; handle: string }>();
  const [data, setData] = useState<ProfileResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    authedGet<ProfileResponse>(`/creators/${params.platform}/${encodeURIComponent(params.handle)}`)
      .then((res) => {
        if (!cancelled) setData(res);
      })
      .catch((err) => {
        if (!cancelled) setError(err instanceof ApiError ? err.message : "Could not load profile.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [params.platform, params.handle]);

  if (loading) return <main className="p-8 text-sm text-neutral-500">Loading profile...</main>;
  if (error) return <main className="p-8 text-sm text-red-600">{error}</main>;
  if (!data) return null;

  const { profile, authenticity } = data;

  return (
    <main className="mx-auto max-w-3xl space-y-8 p-8">
      <header>
        <h1 className="text-2xl font-semibold">{profile.displayName}</h1>
        <p className="text-sm text-neutral-500">
          @{profile.handle} · {profile.platform} · via provider &quot;{data.provider}&quot;
        </p>
      </header>

      <section className="grid grid-cols-3 gap-4">
        <Stat label="Followers" value={profile.followers.value?.toLocaleString() ?? "—"} badge={profile.followers.label} />
        <Stat label="Engagement rate" value={profile.engagementRate.value != null ? `${profile.engagementRate.value}%` : "—"} badge={profile.engagementRate.label} />
        <Stat label="Niche" value={profile.niche ?? "—"} />
      </section>

      <section className="rounded-lg border border-neutral-200 p-6">
        <h2 className="text-lg font-medium">Authenticity score</h2>
        <p className="mt-2 text-3xl font-semibold">{authenticity.score} / 100</p>
        <ul className="mt-4 space-y-2 text-sm">
          {authenticity.signals.map((s) => (
            <li key={s.name} className={s.impact === "negative" ? "text-red-700" : s.impact === "positive" ? "text-green-700" : "text-neutral-600"}>
              <span className="font-medium">{s.name}:</span> {s.detail}
            </li>
          ))}
        </ul>
        <p className="mt-4 text-xs italic text-neutral-500">
          This is an automated estimate based on public engagement patterns, not proof of authenticity or fraud.
        </p>
      </section>

      {profile.followersHistory.length > 0 && (
        <section className="rounded-lg border border-neutral-200 p-6">
          <h2 className="text-lg font-medium">Follower history</h2>
          <table className="mt-3 w-full text-sm">
            <tbody>
              {profile.followersHistory.map((point) => (
                <tr key={point.capturedAt} className="border-b border-neutral-100">
                  <td className="py-1.5 pr-4 text-neutral-500">{new Date(point.capturedAt).toLocaleDateString()}</td>
                  <td className="py-1.5 font-medium">{point.followers.toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}

      <section className="rounded-lg border border-neutral-200 p-6">
        <h2 className="text-lg font-medium">Audience</h2>
        <dl className="mt-3 grid grid-cols-3 gap-4 text-sm">
          <div>
            <dt className="text-neutral-500">Top age range</dt>
            <dd className="font-medium">{profile.audience.topAgeRange.value ?? "Unavailable"}</dd>
          </div>
          <div>
            <dt className="text-neutral-500">Top country</dt>
            <dd className="font-medium">{profile.audience.topCountry.value ?? "Unavailable"}</dd>
          </div>
          <div>
            <dt className="text-neutral-500">Gender split</dt>
            <dd className="font-medium">
              {profile.audience.genderSplit.value
                ? `${profile.audience.genderSplit.value.female}% F / ${profile.audience.genderSplit.value.male}% M`
                : "Unavailable"}
            </dd>
          </div>
        </dl>
      </section>
    </main>
  );
}

function Stat({ label, value, badge }: { label: string; value: string; badge?: string }) {
  return (
    <div className="rounded-lg border border-neutral-200 p-4">
      <p className="text-xs text-neutral-500">{label}</p>
      <p className="mt-1 text-xl font-semibold">{value}</p>
      {badge && <p className="mt-1 text-[10px] uppercase tracking-wide text-neutral-400">{badge}</p>}
    </div>
  );
}

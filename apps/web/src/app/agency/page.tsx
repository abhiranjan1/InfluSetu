"use client";

import Link from "next/link";
import { DashboardShell } from "@/components/dashboard-shell";
import { useI18n } from "@/lib/i18n/provider";

const FEATURES = [
  { href: "/discovery", title: "Discovery", desc: "Search creators by niche, platform and follower range." },
  { href: "/campaigns", title: "Campaigns", desc: "Create campaigns, assign creators, move them through the workflow." },
  { href: "/ai-agent", title: "AI Agent", desc: "Turn a campaign brief into a suggested niche + filters." },
  { href: "/billing", title: "Billing", desc: "See your plan, credit balance and recent activity." },
  { href: "/calculators", title: "Free Calculators", desc: "Engagement-rate and fake-follower tools, no login needed." },
];

export default function AgencyPage() {
  const { dictionary: t } = useI18n();
  return (
    <DashboardShell role="AGENCY">
      <h1 className="text-xl font-semibold">{t.dashboard.agencyTitle}</h1>
      <p className="mt-2 text-sm text-slate-600">{t.dashboard.agencySubtitle}</p>
      <div className="mt-6 grid grid-cols-2 gap-4">
        {FEATURES.map((f) => (
          <Link key={f.href} href={f.href} className="rounded-lg border border-slate-200 p-4 hover:border-slate-300 hover:bg-slate-50">
            <p className="font-medium">{f.title}</p>
            <p className="mt-1 text-sm text-slate-600">{f.desc}</p>
          </Link>
        ))}
      </div>
    </DashboardShell>
  );
}

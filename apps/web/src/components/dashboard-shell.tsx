"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import type { Role } from "@/lib/roles";
import { clearAuth } from "@/lib/auth";
import { useI18n, LanguageSwitcher } from "@/lib/i18n/provider";
import type { Dictionary } from "@/lib/i18n/dictionaries/en";

function navByRole(t: Dictionary): Record<Role, Array<{ label: string; href: string }>> {
  return {
    SUPER_ADMIN: [
      { label: t.nav.overview, href: "/admin" },
      { label: t.nav.discovery, href: "/discovery" },
      { label: t.nav.campaigns, href: "/campaigns" },
      { label: t.nav.billing, href: "/billing" },
      { label: t.nav.aiAgent, href: "/ai-agent" },
    ],
    AGENCY: [
      { label: t.nav.discovery, href: "/discovery" },
      { label: t.nav.campaigns, href: "/campaigns" },
      { label: t.nav.marketplace, href: "/marketplace/manage" },
      { label: t.nav.brandMonitoring, href: "/brand-monitoring" },
      { label: t.nav.sentiment, href: "/sentiment" },
      { label: t.nav.billing, href: "/billing" },
      { label: t.nav.aiAgent, href: "/ai-agent" },
      { label: t.nav.freeCalculators, href: "/calculators" },
    ],
    BRAND: [
      { label: t.nav.discovery, href: "/discovery" },
      { label: t.nav.campaigns, href: "/campaigns" },
      { label: t.nav.marketplace, href: "/marketplace" },
      { label: t.nav.brandMonitoring, href: "/brand-monitoring" },
      { label: t.nav.sentiment, href: "/sentiment" },
      { label: t.nav.aiAgent, href: "/ai-agent" },
    ],
    INFLUENCER: [
      { label: t.nav.marketplace, href: "/marketplace" },
      { label: t.nav.freeCalculators, href: "/calculators" },
    ],
  };
}

export function DashboardShell({ role, children }: { role: Role; children?: React.ReactNode }) {
  const router = useRouter();
  const { dictionary: t } = useI18n();
  const nav = navByRole(t)[role];

  function handleLogout() {
    clearAuth();
    router.push("/login");
  }

  return (
    <div className="flex min-h-screen">
      <aside className="flex w-56 shrink-0 flex-col justify-between border-r border-slate-200 bg-white p-4">
        <div>
          <p className="mb-6 text-sm font-semibold text-slate-500">{t.roleLabel[role]}</p>
          <nav className="space-y-1">
            {nav.map((item) => (
              <Link key={item.href} href={item.href} className="block rounded-md px-3 py-2 text-sm text-slate-700 hover:bg-slate-100">
                {item.label}
              </Link>
            ))}
          </nav>
        </div>
        <div className="space-y-3">
          <label className="block text-xs text-slate-500">
            {t.language.label}
            <LanguageSwitcher className="mt-1 block w-full rounded-md border border-slate-300 px-2 py-1.5 text-xs" />
          </label>
          <button onClick={handleLogout} className="block w-full rounded-md px-3 py-2 text-left text-sm text-slate-500 hover:bg-slate-100">
            {t.nav.logout}
          </button>
        </div>
      </aside>
      <main className="flex-1 p-8">{children}</main>
    </div>
  );
}

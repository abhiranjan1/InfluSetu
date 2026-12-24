"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Button } from "@influsetu/ui";
import { apiPost, ApiError } from "@/lib/api";
import { saveAuth, DASHBOARD_PATH_BY_ROLE, type AuthTokens } from "@/lib/auth";
import { useI18n, LanguageSwitcher } from "@/lib/i18n/provider";

export default function RegisterPage() {
  const router = useRouter();
  const { dictionary: t } = useI18n();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [accountType, setAccountType] = useState<"AGENCY" | "BRAND" | "INFLUENCER">("AGENCY");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const tokens = await apiPost<AuthTokens>("/auth/register", { email, password, name: name || undefined, accountType });
      saveAuth(tokens);
      router.push(DASHBOARD_PATH_BY_ROLE[tokens.user.role]);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not register. Is the API running?");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-sm flex-col justify-center gap-6 px-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">{t.auth.registerTitle}</h1>
        <LanguageSwitcher />
      </div>
      <p className="text-xs text-neutral-500">{t.auth.registerSubtitle}</p>
      <form onSubmit={handleSubmit} className="flex flex-col gap-3">
        <label className="flex flex-col text-xs font-medium text-neutral-600">
          {t.auth.accountType}
          <select
            value={accountType}
            onChange={(e) => setAccountType(e.target.value as typeof accountType)}
            className="mt-1 rounded-md border border-neutral-300 px-3 py-2 text-sm text-black"
          >
            <option value="AGENCY">{t.auth.accountTypeAgency}</option>
            <option value="BRAND">{t.auth.accountTypeBrand}</option>
            <option value="INFLUENCER">{t.auth.accountTypeInfluencer}</option>
          </select>
        </label>
        <label className="flex flex-col text-xs font-medium text-neutral-600">
          {t.auth.name}
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="mt-1 rounded-md border border-neutral-300 px-3 py-2 text-sm text-black"
          />
        </label>
        <label className="flex flex-col text-xs font-medium text-neutral-600">
          {t.auth.email}
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="mt-1 rounded-md border border-neutral-300 px-3 py-2 text-sm text-black"
          />
        </label>
        <label className="flex flex-col text-xs font-medium text-neutral-600">
          {t.auth.password}
          <input
            type="password"
            required
            minLength={8}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="mt-1 rounded-md border border-neutral-300 px-3 py-2 text-sm text-black"
          />
        </label>
        {error && <p className="text-sm text-red-600">{error}</p>}
        <Button type="submit" disabled={loading} className="mt-2">
          {loading ? t.auth.creatingAccount : t.auth.registerButton}
        </Button>
      </form>
      <div className="flex items-center gap-2 text-xs text-neutral-400">
        <span className="h-px flex-1 bg-neutral-200" />
        or
        <span className="h-px flex-1 bg-neutral-200" />
      </div>
      <a
        href={`${process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3001"}/auth/google`}
        className="rounded-md border border-neutral-300 px-4 py-2 text-center text-sm font-medium hover:bg-neutral-50"
      >
        Continue with Google
      </a>
      <p className="text-center text-[11px] text-neutral-400">
        Google sign-up always creates an Agency account today — use the form above for Brand or Influencer.
      </p>
      <p className="text-center text-sm text-neutral-600">
        {t.auth.haveAccount} <Link href="/login" className="font-medium underline">{t.auth.logIn}</Link>
      </p>
    </main>
  );
}

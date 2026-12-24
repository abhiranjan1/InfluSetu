"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Button } from "@influsetu/ui";
import { apiPost, ApiError } from "@/lib/api";
import { saveAuth, DASHBOARD_PATH_BY_ROLE, type AuthTokens } from "@/lib/auth";
import { useI18n, LanguageSwitcher } from "@/lib/i18n/provider";

export default function LoginPage() {
  const router = useRouter();
  const { dictionary: t } = useI18n();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const tokens = await apiPost<AuthTokens>("/auth/login", { email, password });
      saveAuth(tokens);
      router.push(DASHBOARD_PATH_BY_ROLE[tokens.user.role]);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not log in. Is the API running?");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-sm flex-col justify-center gap-6 px-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">{t.auth.loginTitle}</h1>
        <LanguageSwitcher />
      </div>
      <form onSubmit={handleSubmit} className="flex flex-col gap-3">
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
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="mt-1 rounded-md border border-neutral-300 px-3 py-2 text-sm text-black"
          />
        </label>
        <Link href="/forgot-password" className="text-right text-xs font-medium text-neutral-500 underline">
          {t.auth.forgotPassword}
        </Link>
        {error && <p className="text-sm text-red-600">{error}</p>}
        <Button type="submit" disabled={loading} className="mt-2">
          {loading ? t.auth.loggingIn : t.auth.loginButton}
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
      <p className="text-center text-sm text-neutral-600">
        {t.auth.noAccount} <Link href="/register" className="font-medium underline">{t.auth.signUp}</Link>
      </p>
    </main>
  );
}

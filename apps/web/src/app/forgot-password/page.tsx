"use client";

import { useState } from "react";
import Link from "next/link";
import { Button } from "@influsetu/ui";
import { apiPost, ApiError } from "@/lib/api";
import { useI18n, LanguageSwitcher } from "@/lib/i18n/provider";

export default function ForgotPasswordPage() {
  const { dictionary: t } = useI18n();
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      // The API always returns the same generic response whether or not the email exists
      // (prevents account enumeration) — so "sent" means "the request went through", not
      // "that email is definitely registered".
      await apiPost("/auth/forgot-password", { email });
      setSent(true);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not reach the API.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-sm flex-col justify-center gap-6 px-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">{t.auth.forgotPasswordTitle}</h1>
        <LanguageSwitcher />
      </div>
      {sent ? (
        <p className="text-sm text-neutral-700">{t.auth.forgotPasswordSent}</p>
      ) : (
        <form onSubmit={handleSubmit} className="flex flex-col gap-3">
          <p className="text-sm text-neutral-600">{t.auth.forgotPasswordSubtitle}</p>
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
          {error && <p className="text-sm text-red-600">{error}</p>}
          <Button type="submit" disabled={loading} className="mt-2">
            {loading ? t.auth.forgotPasswordSending : t.auth.forgotPasswordButton}
          </Button>
        </form>
      )}
      <p className="text-center text-sm text-neutral-600">
        <Link href="/login" className="font-medium underline">{t.auth.backToLogin}</Link>
      </p>
    </main>
  );
}

"use client";

import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { Button } from "@influsetu/ui";
import { apiPost, ApiError } from "@/lib/api";
import { useI18n, LanguageSwitcher } from "@/lib/i18n/provider";

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={<main className="p-8 text-sm text-neutral-500">Loading...</main>}>
      <ResetPasswordForm />
    </Suspense>
  );
}

function ResetPasswordForm() {
  const { dictionary: t } = useI18n();
  const searchParams = useSearchParams();
  const token = searchParams.get("token");
  const [newPassword, setNewPassword] = useState("");
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!token) return;
    setLoading(true);
    setError(null);
    try {
      await apiPost("/auth/reset-password", { token, newPassword });
      setDone(true);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not reach the API.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-sm flex-col justify-center gap-6 px-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">{t.auth.resetPasswordTitle}</h1>
        <LanguageSwitcher />
      </div>
      {!token ? (
        <p className="text-sm text-red-600">{t.auth.resetPasswordInvalidLink}</p>
      ) : done ? (
        <p className="text-sm text-neutral-700">{t.auth.resetPasswordSuccess}</p>
      ) : (
        <form onSubmit={handleSubmit} className="flex flex-col gap-3">
          <label className="flex flex-col text-xs font-medium text-neutral-600">
            {t.auth.newPassword}
            <input
              type="password"
              required
              minLength={8}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="mt-1 rounded-md border border-neutral-300 px-3 py-2 text-sm text-black"
            />
          </label>
          {error && <p className="text-sm text-red-600">{error}</p>}
          <Button type="submit" disabled={loading} className="mt-2">
            {loading ? t.auth.resetPasswordSaving : t.auth.resetPasswordButton}
          </Button>
        </form>
      )}
      <p className="text-center text-sm text-neutral-600">
        <Link href="/login" className="font-medium underline">{t.auth.backToLogin}</Link>
      </p>
    </main>
  );
}

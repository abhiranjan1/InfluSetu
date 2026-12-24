"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { saveAuth, DASHBOARD_PATH_BY_ROLE, type StoredUser } from "@/lib/auth";

export default function GoogleCallbackPage() {
  return (
    <Suspense fallback={<main className="p-8 text-sm text-neutral-500">Signing you in...</main>}>
      <GoogleCallback />
    </Suspense>
  );
}

function GoogleCallback() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const accessToken = searchParams.get("accessToken");
    const refreshToken = searchParams.get("refreshToken");
    const id = searchParams.get("id");
    const email = searchParams.get("email");
    const role = searchParams.get("role") as StoredUser["role"] | null;
    const agencyId = searchParams.get("agencyId");

    if (!accessToken || !refreshToken || !id || !email || !role) {
      setError("Google sign-in didn't return the expected details. Please try again.");
      return;
    }

    const user: StoredUser = { id, email, role, agencyId: agencyId || null };
    saveAuth({ accessToken, refreshToken, user });

    // Replace (not push) so the tokens don't linger as a back-button-reachable URL in history.
    router.replace(DASHBOARD_PATH_BY_ROLE[role]);
  }, [router, searchParams]);

  if (error) {
    return (
      <main className="mx-auto flex min-h-screen max-w-sm flex-col items-center justify-center gap-3 px-4 text-center">
        <p className="text-sm text-red-600">{error}</p>
        <a href="/login" className="text-sm underline">
          Back to login
        </a>
      </main>
    );
  }

  return <main className="p-8 text-sm text-neutral-500">Signing you in...</main>;
}

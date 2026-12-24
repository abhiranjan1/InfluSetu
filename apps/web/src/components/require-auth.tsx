"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { getAccessToken, getStoredUser, type StoredUser } from "@/lib/auth";

/**
 * Client-side route guard: redirects to /login if there's no stored token. This is a UX
 * convenience only — the real enforcement is the API's JwtAuthGuard on every protected
 * endpoint, so a skipped redirect never exposes data, only a failed fetch.
 */
export function RequireAuth({ children }: { children: (user: StoredUser) => React.ReactNode }) {
  const router = useRouter();
  const [user, setUser] = useState<StoredUser | null | undefined>(undefined); // undefined = still checking

  useEffect(() => {
    const token = getAccessToken();
    const storedUser = getStoredUser();
    if (!token || !storedUser) {
      router.replace("/login");
      return;
    }
    setUser(storedUser);
  }, [router]);

  if (!user) {
    return <div className="p-8 text-sm text-neutral-500">Checking session...</div>;
  }

  return <>{children(user)}</>;
}

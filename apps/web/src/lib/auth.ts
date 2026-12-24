"use client";

const ACCESS_TOKEN_KEY = "influsetu_access_token";
const REFRESH_TOKEN_KEY = "influsetu_refresh_token";
const USER_KEY = "influsetu_user";

export interface StoredUser {
  id: string;
  email: string;
  role: "SUPER_ADMIN" | "AGENCY" | "BRAND" | "INFLUENCER";
  agencyId: string | null;
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
  user: StoredUser;
}

// Browser storage access is wrapped in try/catch per project convention — it can throw or
// be unavailable in some contexts (private browsing, SSR), and these are non-critical conveniences.
export function saveAuth(tokens: AuthTokens): void {
  try {
    localStorage.setItem(ACCESS_TOKEN_KEY, tokens.accessToken);
    localStorage.setItem(REFRESH_TOKEN_KEY, tokens.refreshToken);
    localStorage.setItem(USER_KEY, JSON.stringify(tokens.user));
  } catch {
    // ignore — storage unavailable
  }
}

export function getAccessToken(): string | null {
  try {
    return localStorage.getItem(ACCESS_TOKEN_KEY);
  } catch {
    return null;
  }
}

export function getStoredUser(): StoredUser | null {
  try {
    const raw = localStorage.getItem(USER_KEY);
    return raw ? (JSON.parse(raw) as StoredUser) : null;
  } catch {
    return null;
  }
}

export function clearAuth(): void {
  try {
    localStorage.removeItem(ACCESS_TOKEN_KEY);
    localStorage.removeItem(REFRESH_TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
  } catch {
    // ignore
  }
}

export const DASHBOARD_PATH_BY_ROLE: Record<StoredUser["role"], string> = {
  SUPER_ADMIN: "/admin",
  AGENCY: "/agency",
  BRAND: "/brand",
  INFLUENCER: "/influencer",
};

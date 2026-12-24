import { getAccessToken } from "./auth";

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3001";

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    message: string,
  ) {
    super(message);
  }
}

async function request<T>(
  method: "GET" | "POST" | "PATCH" | "DELETE",
  path: string,
  body?: unknown,
  token?: string,
): Promise<T> {
  const res = await fetch(`${API_URL}${path}`, {
    method,
    headers: {
      ...(body !== undefined ? { "Content-Type": "application/json" } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  if (!res.ok) {
    const text = await res.text().catch(() => "");
    let message = text || res.statusText;
    try {
      const parsed = JSON.parse(text);
      message = Array.isArray(parsed.message) ? parsed.message.join(", ") : parsed.message ?? message;
    } catch {
      // body wasn't JSON — keep the raw text
    }
    throw new ApiError(res.status, message);
  }

  if (res.status === 204) return undefined as T;
  return (await res.json()) as T;
}

/** For endpoints that return a raw text/html body (e.g. the white-label report) rather than JSON. */
async function requestText(path: string, token?: string): Promise<string> {
  const res = await fetch(`${API_URL}${path}`, {
    headers: token ? { Authorization: `Bearer ${token}` } : undefined,
  });
  if (!res.ok) {
    const text = await res.text().catch(() => "");
    let message = text || res.statusText;
    try {
      const parsed = JSON.parse(text);
      message = parsed.message ?? message;
    } catch {
      // not JSON — keep raw text
    }
    throw new ApiError(res.status, message);
  }
  return res.text();
}

export const apiGet = <T>(path: string, token?: string) => request<T>("GET", path, undefined, token);
export const apiPost = <T>(path: string, body: unknown, token?: string) => request<T>("POST", path, body, token);
export const apiPatch = <T>(path: string, body: unknown, token?: string) => request<T>("PATCH", path, body, token);
export const apiDelete = <T>(path: string, token?: string) => request<T>("DELETE", path, undefined, token);

/** Convenience wrappers that pull the JWT from local storage automatically (client components only). */
export const authedGet = <T>(path: string) => apiGet<T>(path, getAccessToken() ?? undefined);
export const authedPost = <T>(path: string, body: unknown) => apiPost<T>(path, body, getAccessToken() ?? undefined);
export const authedPatch = <T>(path: string, body: unknown) => apiPatch<T>(path, body, getAccessToken() ?? undefined);
export const authedDelete = <T>(path: string) => apiDelete<T>(path, getAccessToken() ?? undefined);
export const authedGetText = (path: string) => requestText(path, getAccessToken() ?? undefined);

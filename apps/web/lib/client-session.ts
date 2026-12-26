import type { GrcRole, RolePermissions } from "@/lib/grc-store";
import { normalizePermissions, normalizeRole } from "@/lib/api-normalize";

export interface ClientSession {
  accessToken: string;
  refreshToken: string;
  username: string;
  displayName?: string;
  role: GrcRole;
  permissions: RolePermissions;
}

let inMemorySession: ClientSession | null = null;
let refreshInFlight: Promise<ClientSession | null> | null = null;
const sessionListeners = new Set<(session: ClientSession | null) => void>();

export function subscribeSessionChange(
  listener: (session: ClientSession | null) => void
): () => void {
  sessionListeners.add(listener);
  return () => {
    sessionListeners.delete(listener);
  };
}

function notifyListeners(session: ClientSession | null): void {
  for (const listener of sessionListeners) {
    try {
      listener(session ? { ...session } : null);
    } catch {
      // ignore listener errors
    }
  }
}

export function saveClientSession(session: ClientSession): void {
  inMemorySession = { ...session };
  notifyListeners(inMemorySession);
}

export function loadClientSession(): ClientSession | null {
  return inMemorySession ? { ...inMemorySession } : null;
}

export function clearClientSession(): void {
  inMemorySession = null;
  notifyListeners(null);
}

export async function refreshClientSession(apiBase: string): Promise<ClientSession | null> {
  if (refreshInFlight) return refreshInFlight;

  refreshInFlight = (async () => {
    const normalizedBase = apiBase.trim().replace(/\/+$/, "") || "/api";
    const isSameOriginProxy =
      normalizedBase === "/api" ||
      (typeof window !== "undefined" &&
        normalizedBase.startsWith(`${window.location.origin}/`));
    const current = loadClientSession();
    if (!current?.refreshToken && !isSameOriginProxy) {
      return null;
    }
    try {
      const res = await fetch(`${normalizedBase}/auth/refresh`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: isSameOriginProxy ? "same-origin" : "omit",
        body: JSON.stringify(
          current?.refreshToken ? { refreshToken: current.refreshToken } : {}
        ),
      });
      if (!res.ok) return null;
      const data = await res.json().catch(() => null);
      if (!data?.username || !data?.accessToken) return null;
      const role = normalizeRole(data.role);
      const next: ClientSession = {
        accessToken: String(data.accessToken),
        refreshToken: String(data.refreshToken || current?.refreshToken || ""),
        username: String(data.username),
        displayName: String(data.displayName || data.username),
        role,
        permissions: normalizePermissions(data.permissions, role),
      };
      saveClientSession(next);
      return next;
    } catch {
      return null;
    } finally {
      refreshInFlight = null;
    }
  })();

  return refreshInFlight;
}

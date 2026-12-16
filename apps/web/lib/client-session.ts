import type { GrcRole, RolePermissions } from "@/lib/grc-store";

export interface ClientSession {
  accessToken: string;
  refreshToken: string;
  username: string;
  displayName?: string;
  role: GrcRole;
  permissions: RolePermissions;
}

let inMemorySession: ClientSession | null = null;

export function saveClientSession(session: ClientSession): void {
  inMemorySession = { ...session };
}

export function loadClientSession(): ClientSession | null {
  return inMemorySession ? { ...inMemorySession } : null;
}

export function clearClientSession(): void {
  inMemorySession = null;
}

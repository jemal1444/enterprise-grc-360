import { NextRequest, NextResponse } from "next/server";
import {
  GrcRole,
  getStore,
  hashPassword,
  requireRoles,
  toPublicUser,
} from "@/lib/grc-store";

const VALID_ROLES = new Set<GrcRole>([
  "GRC_ADMIN",
  "INTERNAL_AUDITOR",
  "IT_RISK_MANAGER",
  "IS_SECURITY_OFFICER",
  "COMPLIANCE_OFFICER",
  "IT_CONTROL_OWNER",
  "EXECUTIVE_VIEWER",
]);

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const session = requireRoles(
    req,
    ["GRC_ADMIN"],
    "Only GRC Administrators can modify user accounts or roles."
  );
  if (session instanceof NextResponse) return session;

  const { id } = await context.params;
  const userId = Number(id);
  const store = getStore();
  const target = store.users.find((u) => u.id === userId);
  if (!target) {
    return NextResponse.json({ error: "not_found", message: "User not found" }, { status: 404 });
  }

  try {
    const body = await req.json();
    const nextRole =
      typeof body?.role === "string" ? (body.role.trim().toUpperCase() as GrcRole) : target.role;
    const nextEnabled =
      typeof body?.enabled === "boolean" ? body.enabled : target.enabled;
    const nextLocked =
      typeof body?.locked === "boolean" ? body.locked : target.locked;

    if (!VALID_ROLES.has(nextRole)) {
      return NextResponse.json(
        { error: "validation_error", message: "Invalid role specified." },
        { status: 400 }
      );
    }

    const wasActiveAdmin = target.role === "GRC_ADMIN" && target.enabled && !target.locked;
    const staysActiveAdmin = nextRole === "GRC_ADMIN" && nextEnabled && !nextLocked;
    if (wasActiveAdmin && !staysActiveAdmin) {
      const otherActiveAdmins = store.users.filter(
        (u) => u.id !== target.id && u.role === "GRC_ADMIN" && u.enabled && !u.locked
      );
      if (otherActiveAdmins.length === 0) {
        return NextResponse.json(
          {
            error: "forbidden",
            message: "Cannot disable, lock, or demote the last active GRC Administrator.",
          },
          { status: 400 }
        );
      }
    }

    if (typeof body?.displayName === "string" && body.displayName.trim()) {
      target.displayName = body.displayName.trim();
    }
    if (typeof body?.email === "string" && body.email.trim()) {
      target.email = body.email.trim();
    }
    if (typeof body?.department === "string" && body.department.trim()) {
      target.department = body.department.trim();
    }
    if (typeof body?.newPassword === "string" && body.newPassword.length > 0) {
      if (body.newPassword.length < 6) {
        return NextResponse.json(
          { error: "validation_error", message: "Reset password must be at least 6 characters." },
          { status: 400 }
        );
      }
      target.passwordHash = hashPassword(body.newPassword);
    }

    const securityStateChanged =
      target.role !== nextRole || target.enabled !== nextEnabled || target.locked !== nextLocked;
    target.role = nextRole;
    target.enabled = nextEnabled;
    target.locked = nextLocked;

    if (securityStateChanged) {
      for (const [token, info] of store.accessTokens.entries()) {
        if (info.userId === target.id) {
          store.accessTokens.delete(token);
        }
      }
      for (const sessionEntry of store.refreshSessions.values()) {
        if (sessionEntry.userId === target.id) {
          sessionEntry.revoked = true;
        }
      }
    }

    return NextResponse.json(toPublicUser(target));
  } catch {
    return NextResponse.json(
      { error: "bad_request", message: "Invalid user update payload" },
      { status: 400 }
    );
  }
}

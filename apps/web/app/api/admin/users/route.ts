import { NextRequest, NextResponse } from "next/server";
import {
  GrcRole,
  getStore,
  hashPassword,
  nextId,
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

export async function GET(req: NextRequest) {
  const session = requireRoles(
    req,
    ["GRC_ADMIN"],
    "Only GRC Administrators can view and manage user accounts."
  );
  if (session instanceof NextResponse) return session;
  const store = getStore();
  return NextResponse.json({
    users: store.users.map(toPublicUser),
  });
}

export async function POST(req: NextRequest) {
  const session = requireRoles(
    req,
    ["GRC_ADMIN"],
    "Only GRC Administrators can create user accounts."
  );
  if (session instanceof NextResponse) return session;

  try {
    const body = await req.json();
    const username = typeof body?.username === "string" ? body.username.trim() : "";
    const displayName = typeof body?.displayName === "string" ? body.displayName.trim() : "";
    const email = typeof body?.email === "string" ? body.email.trim() : "";
    const department = typeof body?.department === "string" ? body.department.trim() : "";
    const role = (typeof body?.role === "string" ? body.role.trim().toUpperCase() : "") as GrcRole;
    const password = typeof body?.password === "string" ? body.password : "";

    if (!username || username.length < 3) {
      return NextResponse.json(
        { error: "validation_error", message: "Username must be at least 3 characters." },
        { status: 400 }
      );
    }
    if (!VALID_ROLES.has(role)) {
      return NextResponse.json(
        {
          error: "validation_error",
          message:
            "Role must be one of GRC_ADMIN, INTERNAL_AUDITOR, IT_RISK_MANAGER, IS_SECURITY_OFFICER, COMPLIANCE_OFFICER, IT_CONTROL_OWNER, or EXECUTIVE_VIEWER.",
        },
        { status: 400 }
      );
    }
    if (password.length < 6) {
      return NextResponse.json(
        { error: "validation_error", message: "Password must be at least 6 characters." },
        { status: 400 }
      );
    }

    const store = getStore();
    if (store.users.some((u) => u.username.toLowerCase() === username.toLowerCase())) {
      return NextResponse.json(
        { error: "conflict", message: `Username "${username}" already exists.` },
        { status: 409 }
      );
    }

    const created = {
      id: nextId(),
      username,
      displayName: displayName || username,
      email: email || `${username.toLowerCase()}@hijrabank.et`,
      department:
        department ||
        (role === "INTERNAL_AUDITOR"
          ? "Internal Audit"
          : role === "GRC_ADMIN"
          ? "Enterprise GRC Administration"
          : role === "IT_RISK_MANAGER"
          ? "IT Risk Management"
          : role === "IS_SECURITY_OFFICER"
          ? "Information Security / CISO"
          : role === "COMPLIANCE_OFFICER"
          ? "Regulatory Compliance"
          : role === "IT_CONTROL_OWNER"
          ? "IT Operations & Engineering"
          : "Executive Leadership"),
      role,
      passwordHash: hashPassword(password),
      enabled: true,
      locked: false,
      createdAt: new Date().toISOString(),
      lastLoginAt: null,
    };

    store.users.push(created);
    return NextResponse.json(toPublicUser(created), { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "bad_request", message: "Invalid user payload" },
      { status: 400 }
    );
  }
}

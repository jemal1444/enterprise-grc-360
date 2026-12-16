import { NextRequest, NextResponse } from "next/server";
import { setAuthCookies } from "@/lib/auth-cookie";
import { bootstrapWorkspaceAccounts, isSetupRequired, issueTokens } from "@/lib/grc-store";

export async function POST(req: NextRequest) {
  try {
    if (!isSetupRequired()) {
      return NextResponse.json(
        { error: "forbidden", message: "Workspace security is already initialized." },
        { status: 403 }
      );
    }
    const body = await req.json();
    const adminUsername = typeof body?.adminUsername === "string" ? body.adminUsername.trim() : "";
    const adminPassword = typeof body?.adminPassword === "string" ? body.adminPassword : "";
    const adminDisplayName =
      typeof body?.adminDisplayName === "string" ? body.adminDisplayName.trim() : "";

    const auditorUsername =
      typeof body?.auditorUsername === "string" ? body.auditorUsername.trim() : "";
    const auditorPassword =
      typeof body?.auditorPassword === "string" ? body.auditorPassword : "";
    const auditorDisplayName =
      typeof body?.auditorDisplayName === "string" ? body.auditorDisplayName.trim() : "";

    if (!adminUsername || adminUsername.length < 3) {
      return NextResponse.json(
        { error: "validation_error", message: "Admin username must be at least 3 characters." },
        { status: 400 }
      );
    }
    if (adminPassword.length < 6) {
      return NextResponse.json(
        { error: "validation_error", message: "Admin password must be at least 6 characters." },
        { status: 400 }
      );
    }
    if (auditorUsername) {
      if (auditorUsername.toLowerCase() === adminUsername.toLowerCase()) {
        return NextResponse.json(
          {
            error: "validation_error",
            message: "Internal Auditor username must differ from Admin username.",
          },
          { status: 400 }
        );
      }
      if (auditorPassword.length < 6) {
        return NextResponse.json(
          {
            error: "validation_error",
            message: "Internal Auditor password must be at least 6 characters.",
          },
          { status: 400 }
        );
      }
    }

    const { admin, auditor } = bootstrapWorkspaceAccounts({
      adminUsername,
      adminPassword,
      adminDisplayName,
      auditorUsername: auditorUsername || undefined,
      auditorPassword: auditorPassword || undefined,
      auditorDisplayName: auditorDisplayName || undefined,
    });

    const issued = issueTokens(admin);
    const res = NextResponse.json(
      {
        ...issued,
        auditorCreated: Boolean(auditor),
      },
      { status: 201 }
    );
    setAuthCookies(req, res, issued.accessToken, issued.refreshToken);
    return res;
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to initialize accounts";
    const status = message.toLowerCase().includes("already initialized") ? 403 : 400;
    return NextResponse.json({ error: "bootstrap_error", message }, { status });
  }
}

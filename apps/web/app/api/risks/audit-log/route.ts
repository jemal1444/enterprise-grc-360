import { NextRequest, NextResponse } from "next/server";
import { authenticate, getStore, resolveAuditActorRole } from "@/lib/grc-store";

export async function GET(req: NextRequest) {
  const auth = authenticate(req);
  if (auth instanceof NextResponse) return auth;

  const { searchParams } = new URL(req.url);
  const riskIdParam = searchParams.get("riskId");
  const eventTypeParam = searchParams.get("eventType");
  const actorRoleParam = searchParams.get("actorRole");

  let logs = getStore().riskAuditLogs.map((entry) => ({
    ...entry,
    actor_role: resolveAuditActorRole(entry),
  }));

  if (riskIdParam && riskIdParam !== "ALL") {
    const riskId = Number(riskIdParam);
    if (Number.isFinite(riskId)) {
      logs = logs.filter((entry) => entry.risk_id === riskId);
    }
  }

  if (eventTypeParam && eventTypeParam !== "ALL") {
    logs = logs.filter((entry) => entry.event_type === eventTypeParam);
  }

  if (actorRoleParam && actorRoleParam !== "ALL") {
    logs = logs.filter((entry) => entry.actor_role === actorRoleParam);
  }

  return NextResponse.json(logs);
}

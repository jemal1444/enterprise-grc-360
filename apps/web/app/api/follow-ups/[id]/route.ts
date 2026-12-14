import { NextRequest, NextResponse } from "next/server";
import { authenticate, getStore } from "@/lib/grc-store";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = authenticate(req);
  if (auth instanceof NextResponse) return auth;
  const { id } = await context.params;
  const followUp = getStore().followUps.find((f) => f.id === Number(id));
  if (!followUp) {
    return NextResponse.json({ error: "not_found" }, { status: 404 });
  }
  const body = await req.json();
  if (typeof body?.status === "string") followUp.status = body.status;
  if (typeof body?.managementResponse === "string") followUp.managementResponse = body.managementResponse;
  if (typeof body?.actionOwner === "string") followUp.actionOwner = body.actionOwner;
  if (typeof body?.dueDate === "string") followUp.dueDate = body.dueDate;
  if (typeof body?.verificationStatus === "string") {
    followUp.verificationStatus = body.verificationStatus;
    if (body.verificationStatus === "VERIFIED") {
      followUp.status = "VERIFIED";
    }
  }
  followUp.updatedAt = new Date().toISOString();
  return NextResponse.json(followUp);
}

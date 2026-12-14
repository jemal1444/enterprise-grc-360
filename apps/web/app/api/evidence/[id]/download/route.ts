import { NextRequest, NextResponse } from "next/server";
import { authenticate, getStore } from "@/lib/grc-store";

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = authenticate(req);
  if (auth instanceof NextResponse) return auth;
  const { id } = await context.params;
  const item = getStore().evidence.find((e) => e.id === Number(id));
  if (!item) return NextResponse.json({ error: "not_found" }, { status: 404 });
  const safeName = item.original_filename.replace(/[\r\n"]/g, "_");
  return new NextResponse(new Uint8Array(item.data), {
    status: 200,
    headers: {
      "Content-Type": "application/octet-stream",
      "Content-Disposition": `attachment; filename="${safeName}"`,
    },
  });
}

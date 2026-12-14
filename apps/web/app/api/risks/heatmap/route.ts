import { NextRequest, NextResponse } from "next/server";
import { authenticate, getStore } from "@/lib/grc-store";

export async function GET(req: NextRequest) {
  const auth = authenticate(req);
  if (auth instanceof NextResponse) return auth;
  const counts = new Map<string, { likelihood: number; impact: number; risk_count: number }>();
  for (const r of getStore().risks) {
    if (
      r.inherent_likelihood != null &&
      r.inherent_impact != null &&
      r.inherent_likelihood >= 1 &&
      r.inherent_likelihood <= 5 &&
      r.inherent_impact >= 1 &&
      r.inherent_impact <= 5
    ) {
      const key = `${r.inherent_likelihood}-${r.inherent_impact}`;
      const cur = counts.get(key) || {
        likelihood: r.inherent_likelihood,
        impact: r.inherent_impact,
        risk_count: 0,
      };
      cur.risk_count += 1;
      counts.set(key, cur);
    }
  }
  return NextResponse.json(Array.from(counts.values()));
}

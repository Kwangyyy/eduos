import { NextResponse } from "next/server";
import { generateSchoolAnalytics } from "@/lib/aiAnalytics";
import { currentActor } from "@/lib/auth";

export const dynamic = "force-dynamic";

// Aggregates the caller's whole school. GET so the exec dashboard can load on mount.
export async function GET() {
  const actor = await currentActor();
  if (!actor) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  try {
    return NextResponse.json(await generateSchoolAnalytics(actor.tenantId));
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "analytics failed" },
      { status: 500 },
    );
  }
}

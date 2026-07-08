import { NextResponse } from "next/server";
import { generateSchoolAnalytics } from "@/lib/aiAnalytics";

export const dynamic = "force-dynamic";

// No inputs — aggregates the whole school. GET so the exec dashboard can load on mount.
export async function GET() {
  try {
    return NextResponse.json(await generateSchoolAnalytics());
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "analytics failed" },
      { status: 500 },
    );
  }
}

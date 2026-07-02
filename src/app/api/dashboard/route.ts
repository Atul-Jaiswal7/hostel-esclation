import { NextRequest, NextResponse } from "next/server";
import { getDashboardData } from "@/lib/backend";
import { requireUser } from "@/lib/rbac";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  try {
    const user = await requireUser(request);
    const dashboard = await getDashboardData(user);
    return NextResponse.json({ dashboard });
  } catch (error) {
    const status = (error as Error & { status?: number }).status || 500;
    return NextResponse.json({ error: error instanceof Error ? error.message : "Failed to load dashboard" }, { status });
  }
}

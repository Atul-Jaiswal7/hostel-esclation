import { NextRequest, NextResponse } from "next/server";
import { requireRole, requireUser } from "@/lib/rbac";
import { getSlaSettings, updateSlaSettings } from "@/lib/backend";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  try {
    const user = await requireUser(request);
    await requireRole(request, ["admin"]);

    const slaSettings = await getSlaSettings();
    return NextResponse.json({ slaHours: slaSettings });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to fetch SLA settings" },
      { status: 401 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const user = await requireRole(request, ["admin"]);

    const body = await request.json();
    const { slaHours } = body;

    if (!slaHours) {
      return NextResponse.json(
        { error: "slaHours is required" },
        { status: 400 }
      );
    }

    await updateSlaSettings(slaHours);

    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to update SLA settings" },
      { status: 500 }
    );
  }
}

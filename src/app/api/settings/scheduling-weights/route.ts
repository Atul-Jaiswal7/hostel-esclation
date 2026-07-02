import { NextRequest, NextResponse } from "next/server";
import { requireRole, requireUser } from "@/lib/rbac";
import { getSchedulingWeights, updateSchedulingWeights } from "@/lib/backend";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  try {
    const user = await requireUser(request);
    await requireRole(request, ["admin"]);

    const weights = await getSchedulingWeights();
    return NextResponse.json({ schedulingWeights: weights });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to fetch scheduling weights" },
      { status: 401 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const user = await requireRole(request, ["admin"]);

    const body = await request.json();
    const { schedulingWeights } = body;

    if (!schedulingWeights) {
      return NextResponse.json(
        { error: "schedulingWeights is required" },
        { status: 400 }
      );
    }

    await updateSchedulingWeights(schedulingWeights);

    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to update scheduling weights" },
      { status: 500 }
    );
  }
}

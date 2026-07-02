import { NextRequest, NextResponse } from "next/server";
import { updateEscalationStatus } from "@/lib/backend";
import { requireRole } from "@/lib/rbac";

export const runtime = "nodejs";

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireRole(request, ["team_member", "supervisor", "hostel_office", "admin"]);
  const { id } = await params;
  const { status, commentText, workNote, cannotResolveReason, suggestedAction } = await request.json();
  if (!status) {
    return NextResponse.json({ error: "Status is required" }, { status: 400 });
  }

  try {
    await updateEscalationStatus(id, {
      actor: user,
      status,
      commentText,
      workNote,
      cannotResolveReason,
      suggestedAction,
    });
    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to update status" },
      { status: 400 }
    );
  }
}

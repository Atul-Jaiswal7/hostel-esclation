import { NextRequest, NextResponse } from "next/server";
import { complaintService } from "@/services";
import { requireRole } from "@/lib/rbac";
import { updateComplaintStatusSchema } from "@/validators";

export const runtime = "nodejs";

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireRole(request, ["team_member", "supervisor", "hostel_office", "admin"]);
  const { id } = await params;

  try {
    const body = await request.json();
    const validatedData = updateComplaintStatusSchema.parse({ ...body, complaintId: id });

    await complaintService.updateStatus(
      validatedData.complaintId,
      validatedData.status,
      user,
      validatedData.comment,
      validatedData.cannotResolveReason,
      validatedData.suggestedAction
    );
    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to update status" },
      { status: 400 }
    );
  }
}

import { NextRequest, NextResponse } from "next/server";
import { complaintService } from "@/services";
import { requireRole } from "@/lib/rbac";
import { assignTeamMemberSchema } from "@/validators";

export const runtime = "nodejs";

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireRole(request, ["supervisor", "hostel_office", "admin"]);
  const { id } = await params;

  try {
    const body = await request.json();
    const validatedData = assignTeamMemberSchema.parse({ ...body, complaintId: id });

    await complaintService.assignTeamMember(
      validatedData.complaintId,
      validatedData.teamMemberId,
      user,
      validatedData.notes
    );

    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to assign team member" },
      { status: 400 }
    );
  }
}

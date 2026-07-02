import { NextRequest, NextResponse } from "next/server";
import { assignComplaint } from "@/lib/backend";
import { requireRole } from "@/lib/rbac";

export const runtime = "nodejs";

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireRole(request, ["supervisor", "hostel_office", "admin"]);
  const { id } = await params;

  const { teamMemberId, supervisorUserId, externalVendor, notes } = await request.json();
  if (!teamMemberId && !supervisorUserId && !externalVendor) {
    return NextResponse.json({ error: "An assignee is required" }, { status: 400 });
  }

  await assignComplaint({
    complaintId: id,
    actor: user,
    supervisorUserId: supervisorUserId || undefined,
    teamMemberUserId: teamMemberId || undefined,
    assignmentType: externalVendor ? "external_vendor" : teamMemberId ? "team_member" : "supervisor",
    externalVendor: externalVendor || undefined,
    notes: notes || null,
  });

  return NextResponse.json({ success: true });
}

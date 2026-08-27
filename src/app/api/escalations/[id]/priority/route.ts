import { NextRequest, NextResponse } from "next/server";
import { complaintService } from "@/services";
import { requireRole } from "@/lib/rbac";
import { updateComplaintPrioritySchema } from "@/validators";

export const runtime = "nodejs";

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireRole(request, ["hostel_office", "admin"]);
    const { id } = await params;
    const body = await request.json();
    const validatedData = updateComplaintPrioritySchema.parse({ ...body, complaintId: id });

    await complaintService.updatePriority(validatedData.complaintId, validatedData.priority, user);
    return NextResponse.json({ success: true });
  } catch (error) {
    const status = (error as Error & { status?: number }).status || 500;
    return NextResponse.json({ error: error instanceof Error ? error.message : "Failed to update priority" }, { status });
  }
}

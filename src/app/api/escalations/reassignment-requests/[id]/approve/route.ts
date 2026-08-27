import { NextRequest, NextResponse } from "next/server";
import { complaintService } from "@/services";
import { requireRole } from "@/lib/rbac";
import { z } from "zod";

const approveSchema = z.object({
  reviewNotes: z.string().optional(),
});

export const runtime = "nodejs";

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireRole(request, ["supervisor", "hostel_office", "admin"]);
  const { id } = await params;

  try {
    const body = await request.json();
    const validatedData = approveSchema.parse(body);

    await complaintService.approveReassignmentRequest(
      id,
      user,
      validatedData.reviewNotes
    );

    return NextResponse.json({ success: true, message: "Reassignment request approved" });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: "Invalid input", details: error.errors },
        { status: 400 }
      );
    }
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to approve reassignment request" },
      { status: 400 }
    );
  }
}

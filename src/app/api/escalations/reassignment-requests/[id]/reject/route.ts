import { NextRequest, NextResponse } from "next/server";
import { complaintService } from "@/services";
import { requireRole } from "@/lib/rbac";
import { z } from "zod";

const rejectSchema = z.object({
  reviewNotes: z.string().min(5, "Review notes must be at least 5 characters").max(500, "Review notes must be less than 500 characters"),
});

export const runtime = "nodejs";

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireRole(request, ["supervisor", "hostel_office", "admin"]);
  const { id } = await params;

  try {
    const body = await request.json();
    const validatedData = rejectSchema.parse(body);

    await complaintService.rejectReassignmentRequest(
      id,
      user,
      validatedData.reviewNotes
    );

    return NextResponse.json({ success: true, message: "Reassignment request rejected" });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: "Invalid input", details: error.errors },
        { status: 400 }
      );
    }
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to reject reassignment request" },
      { status: 400 }
    );
  }
}

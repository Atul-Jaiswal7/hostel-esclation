import { NextRequest, NextResponse } from "next/server";
import { complaintService } from "@/services";
import { requireRole } from "@/lib/rbac";
import { z } from "zod";

const requestReassignmentSchema = z.object({
  reason: z.string().min(10, "Reason must be at least 10 characters").max(500, "Reason must be less than 500 characters"),
  requestedDepartment: z.string().optional(),
});

export const runtime = "nodejs";

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireRole(request, ["team_member"]);
  const { id } = await params;

  try {
    const body = await request.json();
    const validatedData = requestReassignmentSchema.parse(body);

    await complaintService.requestReassignment(
      id,
      user,
      validatedData.reason,
      validatedData.requestedDepartment
    );

    return NextResponse.json({ success: true, message: "Reassignment request submitted" });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: "Invalid input", details: error.errors },
        { status: 400 }
      );
    }
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to submit reassignment request" },
      { status: 400 }
    );
  }
}

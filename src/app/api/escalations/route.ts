import { NextRequest, NextResponse } from "next/server";
import { ZodError } from "zod";
import { complaintService, aiService } from "@/services";
import { complaintRepository } from "@/repositories";
import { requireRole, requireUser } from "@/lib/rbac";
import { createComplaintSchema } from "@/validators";
import { getErrorMessage } from "@/lib/api-error";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  try {
    const user = await requireUser(request);
    const complaints = await complaintRepository.getComplaintsWithDetails(user.id, user.role);
    return NextResponse.json({ escalations: complaints });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Authentication required" }, { status: 401 });
  }
}

export async function POST(request: NextRequest) {
  const user = await requireRole(request, ["student", "hostel_office", "admin"]);

  try {
    const body = await request.json();
    const validatedData = createComplaintSchema.parse(body);

    // Predict department using AI if not provided
    let department = validatedData.department;
    if (!department) {
      department = await aiService.predictDepartment(validatedData.title, validatedData.description);
    }

    const complaintId = await complaintService.createComplaint({
      title: validatedData.title,
      studentName: validatedData.studentName,
      studentEmail: validatedData.studentEmail,
      hostelName: validatedData.hostelName,
      block: validatedData.block,
      floor: validatedData.floor,
      roomNumber: validatedData.roomNumber,
      category: validatedData.category,
      faultType: validatedData.faultType,
      department,
      description: validatedData.description,
      priority: validatedData.priority,
      scope: validatedData.scope,
      createdBy: user.email,
      createdByUserId: user.id,
    });

    return NextResponse.json({ success: true, complaintId });
  } catch (error) {
    if (error instanceof Error && (error as Error & { code?: string }).code === "DUPLICATE_COMPLAINT") {
      return NextResponse.json(
        {
          error: error.message,
          duplicates: (error as Error & { duplicates?: unknown[] }).duplicates || [],
          options: ["Follow Existing Complaint", "Create New Complaint"],
        },
        { status: 409 }
      );
    }

    return NextResponse.json(
      { error: getErrorMessage(error, "Failed to create complaint") },
      { status: error instanceof ZodError ? 400 : 500 }
    );
  }
}

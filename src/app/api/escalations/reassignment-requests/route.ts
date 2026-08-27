import { NextRequest, NextResponse } from "next/server";
import { reassignmentRequestRepository, complaintRepository, userRepository } from "@/repositories";
import { requireRole } from "@/lib/rbac";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  const user = await requireRole(request, ["supervisor", "hostel_office", "admin"]);

  try {
    let requests;

    if (user.role === "supervisor") {
      // Supervisors see reassignment requests for their department
      requests = await reassignmentRequestRepository.findPendingByDepartment(user.department);
    } else {
      // Hostel office and admin see all pending requests
      requests = await reassignmentRequestRepository.findByStatus("PENDING");
    }

    // Fetch complaint and user details
    const enriched = await Promise.all(
      requests.map(async (req) => {
        const complaint = await complaintRepository.findById(req.complaintId);
        const requestedBy = await userRepository.findById(req.requestedByUserId);
        return {
          ...req,
          complaint: complaint ? {
            id: complaint.id,
            title: complaint.title,
            department: complaint.department,
          } : null,
          requestedBy: requestedBy ? {
            id: requestedBy.id,
            name: requestedBy.name,
            email: requestedBy.email,
          } : null,
        };
      })
    );

    return NextResponse.json({ requests: enriched });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to fetch reassignment requests" },
      { status: 400 }
    );
  }
}

import { NextRequest, NextResponse } from "next/server";
import { createEscalation, listEscalations } from "@/lib/backend";
import { requireRole, requireUser } from "@/lib/rbac";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  try {
    const user = await requireUser(request);
    return NextResponse.json({ escalations: await listEscalations(user) });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Authentication required" }, { status: 401 });
  }
}

export async function POST(request: NextRequest) {
  const user = await requireRole(request, ["student", "hostel_office", "admin"]);

  try {
    const body = await request.json();
    const escalationId = await createEscalation({
      ...body,
      createdBy: user.email,
      createdByUserId: user.id,
    });

    return NextResponse.json({ success: true, escalationId });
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
      { error: error instanceof Error ? error.message : "Failed to create escalation" },
      { status: 500 }
    );
  }
}

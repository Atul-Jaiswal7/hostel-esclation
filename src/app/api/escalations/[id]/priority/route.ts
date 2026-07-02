import { NextRequest, NextResponse } from "next/server";
import { updateComplaintPriority } from "@/lib/backend";
import { requireRole } from "@/lib/rbac";

export const runtime = "nodejs";

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireRole(request, ["hostel_office", "admin"]);
    const { id } = await params;
    const { priority } = await request.json();
    if (!priority) {
      return NextResponse.json({ error: "Priority is required" }, { status: 400 });
    }
    await updateComplaintPriority(id, priority, user);
    return NextResponse.json({ success: true });
  } catch (error) {
    const status = (error as Error & { status?: number }).status || 500;
    return NextResponse.json({ error: error instanceof Error ? error.message : "Failed to update priority" }, { status });
  }
}

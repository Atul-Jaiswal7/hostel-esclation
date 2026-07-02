import { NextRequest, NextResponse } from "next/server";
import { updateEmployeeRecord } from "@/lib/backend";
import { requireRole } from "@/lib/rbac";

export const runtime = "nodejs";

export async function PUT(request: NextRequest) {
  const user = await requireRole(request, ["admin"]);

  const { employeeId, updates } = await request.json();
  if (!employeeId || !updates) {
    return NextResponse.json({ error: "employeeId and updates are required" }, { status: 400 });
  }

  if (employeeId === user.id) {
    return NextResponse.json({ error: "Cannot update your own account" }, { status: 400 });
  }

  await updateEmployeeRecord(employeeId, updates);
  return NextResponse.json({ success: true, updatedFields: Object.keys(updates) });
}

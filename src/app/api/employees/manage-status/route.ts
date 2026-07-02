import { NextRequest, NextResponse } from "next/server";
import { deleteEmployeeRecord, updateEmployeeRecord } from "@/lib/backend";
import { requireRole } from "@/lib/rbac";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  const user = await requireRole(request, ["admin"]);

  const { employeeId, action } = await request.json();
  if (!employeeId || !action) {
    return NextResponse.json({ error: "employeeId and action are required" }, { status: 400 });
  }

  if (employeeId === user.id) {
    return NextResponse.json({ error: "Cannot perform action on your own account" }, { status: 400 });
  }

  if (action === "disable") {
    await updateEmployeeRecord(employeeId, { isActive: false });
    return NextResponse.json({ success: true, message: "Employee has been disabled." });
  }

  if (action === "delete") {
    await deleteEmployeeRecord(employeeId);
    return NextResponse.json({ success: true, message: "Employee has been deleted." });
  }

  return NextResponse.json({ error: "Invalid action specified" }, { status: 400 });
}

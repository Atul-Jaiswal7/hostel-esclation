import { NextRequest, NextResponse } from "next/server";
import { listEmployees } from "@/lib/backend";
import { sendHtmlEmail } from "@/lib/email";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  try {
    const { escalationId, studentName, department, oldStatus, newStatus, updatedBy } = await request.json();
    if (!escalationId || !studentName || !department || !oldStatus || !newStatus || !updatedBy) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }

    const body = `<p>Escalation #${escalationId} changed from ${oldStatus} to ${newStatus}.</p><p>Department: ${department}</p><p>Student: ${studentName}</p><p>Updated by: ${updatedBy}</p>`;
    const cowUsers = (await listEmployees()).filter((employee) => employee.role === "hostel_office" && employee.email);
    let sent = 0;

    for (const employee of cowUsers) {
      const result = await sendHtmlEmail(employee.email, `Escalation Status Updated: #${escalationId}`, body);
      if ((result as any).success) sent++;
    }

    return NextResponse.json({ success: true, totalSent: sent, totalFailed: cowUsers.length - sent });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || "Internal server error" }, { status: 500 });
  }
}

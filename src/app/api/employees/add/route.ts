import { NextRequest, NextResponse } from "next/server";
import { addEmployeeRecord, setResetToken } from "@/lib/backend";
import { sendHtmlEmail, getEmployeeInviteEmailHtml } from "@/lib/email";
import { requireRole } from "@/lib/rbac";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  await requireRole(request, ["admin"]);

  const { fullName, email, role, department, hostel, isAdmin } = await request.json();
  if (!fullName || !email) {
    return NextResponse.json({ error: "Full name and email are required" }, { status: 400 });
  }

  const employee = await addEmployeeRecord({
    fullName,
    email,
    role,
    department,
    hostel,
    isAdmin,
  });

  const token = await setResetToken(email);
  const resetUrl = `${process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"}/reset-password?oobCode=${token}`;
  const emailResult = await sendHtmlEmail(email, "Welcome to MANIT Hostel Escalation", getEmployeeInviteEmailHtml(fullName, role, resetUrl));

  const emailSkipped = Boolean((emailResult as { skipped?: boolean }).skipped);
  if (emailSkipped) {
    console.log(`[DEVELOPMENT] Invite email skipped for ${email}. Temp password: ${employee.tempPassword} | Reset link: ${resetUrl}`);
  }

  return NextResponse.json({
    success: true,
    email,
    message: `${fullName} has been invited.`,
    ...(emailSkipped ? { emailSkipped: true, tempPassword: employee.tempPassword, resetUrl } : {}),
  });
}

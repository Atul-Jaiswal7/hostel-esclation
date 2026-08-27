import { NextRequest, NextResponse } from "next/server";
import { addEmployeeRecord, listEmployees, setResetToken } from "@/lib/backend";
import { sendHtmlEmail, getEmployeeInviteEmailHtml } from "@/lib/email";
import { requireRole, requireUser } from "@/lib/rbac";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  try {
    await requireUser(request);
    return NextResponse.json({ employees: await listEmployees() });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Authentication required" }, { status: 401 });
  }
}

export async function POST(request: NextRequest) {
  const user = await requireRole(request, ["admin"]);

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

  const resetToken = await setResetToken(email);
  const resetUrl = `${process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"}/reset-password?oobCode=${resetToken}`;
  const emailResult = await sendHtmlEmail(
    email,
    "Welcome to MANIT Hostel Escalation",
    getEmployeeInviteEmailHtml(fullName, role, resetUrl)
  );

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

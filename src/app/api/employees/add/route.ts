import { NextRequest, NextResponse } from "next/server";
import { addEmployeeRecord, setResetToken } from "@/lib/backend";
import { sendHtmlEmail } from "@/lib/email";
import { requireRole } from "@/lib/rbac";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  await requireRole(request, ["admin"]);

  const { fullName, email, role, department, hostel, isAdmin } = await request.json();
  if (!fullName || !email) {
    return NextResponse.json({ error: "Full name and email are required" }, { status: 400 });
  }

  await addEmployeeRecord({
    fullName,
    email,
    role,
    department,
    hostel,
    isAdmin,
  });

  const token = await setResetToken(email);
  const resetUrl = `${process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"}/reset-password?oobCode=${token}`;
  await sendHtmlEmail(email, "Your MANIT Hostel Escalation account", `<p><a href="${resetUrl}">Set your password here</a></p>`);

  return NextResponse.json({ success: true, email, message: `${fullName} has been invited.` });
}

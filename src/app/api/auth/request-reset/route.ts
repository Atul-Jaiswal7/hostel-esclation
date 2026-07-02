import { NextRequest, NextResponse } from "next/server";
import { setResetToken } from "@/lib/backend";
import { sendHtmlEmail } from "@/lib/email";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  try {
    const { email } = await request.json();
    if (!email) {
      return NextResponse.json({ error: "Email is required" }, { status: 400 });
    }

    const token = await setResetToken(email);
    const resetUrl = `${process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"}/reset-password?oobCode=${token}`;
    const result = await sendHtmlEmail(
      email,
      "Reset your MANIT Hostel Escalation password",
      `
        <p>You requested a password reset.</p>
        <p><a href="${resetUrl}">Click here to reset your password</a></p>
        <p>If you did not request this, you can ignore this email.</p>
      `
    );

    return NextResponse.json({
      success: true,
      skipped: Boolean((result as any).skipped),
    });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to send reset email" },
      { status: 500 }
    );
  }
}

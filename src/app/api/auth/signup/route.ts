import { NextRequest, NextResponse } from "next/server";
import { createOrRefreshStudentAccount } from "@/lib/backend";
import { sendHtmlEmail } from "@/lib/email";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  try {
    const { fullName, email, password } = await request.json();
    if (!fullName || !email || !password) {
      return NextResponse.json({ error: "Full name, email, and password are required" }, { status: 400 });
    }

    const { otp, isNew } = await createOrRefreshStudentAccount({
      fullName,
      email,
      password,
    });

    console.log(`[DEVELOPMENT] Generated OTP for ${email}: ${otp}`);

    const verificationResult = await sendHtmlEmail(
      email,
      "Verify your MANIT Hostel account",
      `
        <p>Your student account is ready.</p>
        <p>Your verification OTP is:</p>
        <h2 style="letter-spacing: 4px;">${otp}</h2>
        <p>This OTP expires in 15 minutes.</p>
        <p>If you did not request this account, you can ignore this email.</p>
      `
    );

    return NextResponse.json({
      success: true,
      message: isNew ? "Account created. Check your email for the OTP." : "Account updated. Check your email for the OTP.",
      skipped: Boolean((verificationResult as any).skipped),
    });
  } catch (error) {
    console.error("[SIGNUP ERROR]", error);
    const message = error instanceof Error ? error.message : "Failed to create account";
    const status = message.toLowerCase().includes("already exists") ? 409 : 500;
    return NextResponse.json({ error: message }, { status });
  }
}

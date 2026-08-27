import { NextRequest, NextResponse } from "next/server";
import { ZodError } from "zod";
import { authService } from "@/services";
import { registerSchema } from "@/validators";
import { sendHtmlEmail, getOtpEmailHtml } from "@/lib/email";
import { getErrorMessage } from "@/lib/api-error";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const validatedData = registerSchema.parse(body);

    const { otp, isNew } = await authService.register({
      fullName: validatedData.fullName,
      email: validatedData.email,
      password: validatedData.password,
    });

    console.log(`[DEVELOPMENT] Generated OTP for ${validatedData.email}: ${otp}`);

    const verificationResult = await sendHtmlEmail(
      validatedData.email,
      "Verify your MANIT Hostel account",
      getOtpEmailHtml(otp)
    );

    return NextResponse.json({
      success: true,
      message: isNew ? "Account created. Check your email for the OTP." : "Account updated. Check your email for the OTP.",
      skipped: Boolean((verificationResult as any).skipped),
    });
  } catch (error) {
    console.error("[SIGNUP ERROR]", error);
    const message = getErrorMessage(error, "Failed to create account");
    const status = error instanceof ZodError
      ? 400
      : message.toLowerCase().includes("already exists")
        ? 409
        : 500;
    return NextResponse.json({ error: message }, { status });
  }
}

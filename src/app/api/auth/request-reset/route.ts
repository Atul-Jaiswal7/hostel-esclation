import { NextRequest, NextResponse } from "next/server";
import { ZodError } from "zod";
import { authService } from "@/services";
import { requestPasswordResetSchema } from "@/validators";
import { sendHtmlEmail, getPasswordResetEmailHtml } from "@/lib/email";
import { getErrorMessage } from "@/lib/api-error";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const validatedData = requestPasswordResetSchema.parse(body);

    const token = await authService.requestPasswordReset(validatedData.email);
    const resetUrl = `${process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"}/reset-password?oobCode=${token}`;
    const result = await sendHtmlEmail(
      validatedData.email,
      "Reset your MANIT Hostel Escalation password",
      getPasswordResetEmailHtml(resetUrl)
    );

    return NextResponse.json({
      success: true,
      skipped: Boolean((result as any).skipped),
    });
  } catch (error) {
    return NextResponse.json(
      { error: getErrorMessage(error, "Failed to send reset email") },
      { status: error instanceof ZodError ? 400 : 500 }
    );
  }
}

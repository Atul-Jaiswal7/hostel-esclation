import { NextRequest, NextResponse } from "next/server";
import { ZodError } from "zod";
import { authService } from "@/services";
import { verifyEmailSchema } from "@/validators";
import { getErrorMessage } from "@/lib/api-error";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const validatedData = verifyEmailSchema.parse(body);

    const success = await authService.verifyEmail(validatedData.email, validatedData.otp);
    if (!success) {
      return NextResponse.json({ error: "Invalid or expired OTP" }, { status: 400 });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json(
      { error: getErrorMessage(error, "Failed to verify email") },
      { status: error instanceof ZodError ? 400 : 500 }
    );
  }
}

import { NextRequest, NextResponse } from "next/server";
import { ZodError } from "zod";
import { authService } from "@/services";
import { resetPasswordSchema } from "@/validators";
import { getErrorMessage } from "@/lib/api-error";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const validatedData = resetPasswordSchema.parse(body);

    const success = await authService.resetPasswordWithToken(validatedData.token, validatedData.password);
    if (!success) {
      return NextResponse.json({ error: "Invalid or expired reset token" }, { status: 400 });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json(
      { error: getErrorMessage(error, "Failed to reset password") },
      { status: error instanceof ZodError ? 400 : 500 }
    );
  }
}

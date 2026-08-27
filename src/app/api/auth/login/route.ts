import { NextRequest, NextResponse } from "next/server";
import { ZodError } from "zod";
import { authService } from "@/services";
import { loginSchema } from "@/validators";
import { getErrorMessage } from "@/lib/api-error";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const validatedData = loginSchema.parse(body);

    const user = await authService.login(validatedData.email, validatedData.password);
    if (!user) {
      return NextResponse.json({ error: "Invalid email or password" }, { status: 401 });
    }

    const { token, expiresAt } = await authService.createSession(user.id);
    const response = NextResponse.json({
      success: true,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
        department: user.department,
        isAdmin: user.isAdmin,
        isActive: user.isActive,
      },
    });

    response.cookies.set({
      name: "escalation_session",
      value: token,
      httpOnly: true,
      sameSite: "lax" as const,
      secure: process.env.NODE_ENV === "production",
      path: "/",
      expires: expiresAt,
    });

    response.cookies.set({
      name: "escalation_role",
      value: user.role,
      httpOnly: false,
      sameSite: "lax" as const,
      secure: process.env.NODE_ENV === "production",
      path: "/",
      expires: expiresAt,
    });

    return response;
  } catch (error) {
    if (error instanceof Error && error.message.toLowerCase().includes("verify your email")) {
      return NextResponse.json({ error: error.message }, { status: 403 });
    }
    const message = getErrorMessage(error, "Failed to sign in");
    return NextResponse.json(
      { error: message },
      { status: error instanceof ZodError ? 400 : 500 }
    );
  }
}

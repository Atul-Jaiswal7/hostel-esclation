import { NextRequest, NextResponse } from "next/server";
import { authenticate, createSession, getRoleCookieOptions, getSessionCookieOptions } from "@/lib/backend";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  try {
    const { email, password } = await request.json();
    if (!email || !password) {
      return NextResponse.json({ error: "Email and password are required" }, { status: 400 });
    }

    const user = await authenticate(email, password);
    if (!user) {
      return NextResponse.json({ error: "Invalid email or password" }, { status: 401 });
    }

    const { token, expiresAt } = await createSession(user.id);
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
    response.cookies.set(getSessionCookieOptions(token, expiresAt));
    response.cookies.set(getRoleCookieOptions(user.role, expiresAt));
    return response;
  } catch (error) {
    if (error instanceof Error && error.message.toLowerCase().includes("verify your email")) {
      return NextResponse.json({ error: error.message }, { status: 403 });
    }
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to sign in" },
      { status: 500 }
    );
  }
}

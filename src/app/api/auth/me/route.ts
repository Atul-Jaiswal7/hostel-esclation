import { NextRequest, NextResponse } from "next/server";
import { authService } from "@/services";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  try {
    const token = request.cookies.get("escalation_session")?.value;
    if (!token) {
      return NextResponse.json({ user: null }, { status: 200 });
    }

    const user = await authService.validateSession(token);
    if (!user) {
      return NextResponse.json({ user: null }, { status: 200 });
    }

    return NextResponse.json({
      user: {
        ...user,
        role: user.role,
      },
    });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to load session" },
      { status: 500 }
    );
  }
}

import { NextRequest, NextResponse } from "next/server";
import { authService } from "@/services";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  const token = request.cookies.get("escalation_session")?.value;
  if (token) {
    await authService.destroySession(token);
  }

  const response = NextResponse.json({ success: true });
  response.cookies.set("escalation_session", "", { path: "/", maxAge: 0 });
  response.cookies.set("escalation_role", "", { path: "/", maxAge: 0 });
  return response;
}

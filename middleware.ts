import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

const roleAccess: Record<string, string[]> = {
  "/employees": ["admin"],
  "/settings": ["admin"],
  "/dashboard": ["student", "team_member", "supervisor", "hostel_office", "admin"],
  "/escalations/new": ["student", "hostel_office", "admin"],
  "/escalations": ["student", "team_member", "supervisor", "hostel_office", "admin"],
};

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const session = request.cookies.get("escalation_session")?.value;
  const role = request.cookies.get("escalation_role")?.value || "student";

  const matchedPath = Object.keys(roleAccess).find((prefix) => pathname.startsWith(prefix));
  if (!matchedPath) return NextResponse.next();

  if (!session) {
    return NextResponse.redirect(new URL("/", request.url));
  }

  const allowedRoles = roleAccess[matchedPath];
  if (!allowedRoles.includes(role)) {
    return NextResponse.redirect(new URL("/dashboard", request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/dashboard/:path*", "/employees/:path*", "/settings/:path*", "/escalations/:path*"],
};

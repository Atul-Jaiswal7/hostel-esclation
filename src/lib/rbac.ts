import type { NextRequest } from "next/server";
import type { SessionUser } from "@/lib/backend";
import type { UserRole } from "@/types";
import { getSessionUserFromRequest, hasRole } from "@/lib/backend";

export async function requireUser(request: NextRequest) {
  const user = await getSessionUserFromRequest(request);
  if (!user) {
    const error = new Error("Authentication required");
    (error as Error & { status?: number }).status = 401;
    throw error;
  }
  return user;
}

export async function requireRole(request: NextRequest, roles: UserRole[]): Promise<SessionUser> {
  const user = await requireUser(request);
  if (!hasRole(user, roles)) {
    const error = new Error("You do not have permission to perform this action.");
    (error as Error & { status?: number }).status = 403;
    throw error;
  }
  return user;
}

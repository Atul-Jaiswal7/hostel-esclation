import { NextRequest, NextResponse } from "next/server";
import { followComplaint } from "@/lib/backend";
import { requireUser } from "@/lib/rbac";

export const runtime = "nodejs";

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireUser(request);
    const { id } = await params;
    await followComplaint(id, user);
    return NextResponse.json({ success: true });
  } catch (error) {
    const status = (error as Error & { status?: number }).status || 500;
    return NextResponse.json({ error: error instanceof Error ? error.message : "Failed to follow complaint" }, { status });
  }
}

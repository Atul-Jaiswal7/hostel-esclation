import { NextRequest, NextResponse } from "next/server";
import { addEscalationComment } from "@/lib/backend";
import { requireUser } from "@/lib/rbac";

export const runtime = "nodejs";

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser(request);
  const { id } = await params;

  const { comment } = await request.json();
  if (!comment) {
    return NextResponse.json({ error: "Comment is required" }, { status: 400 });
  }

  await addEscalationComment(id, {
    author: user.email,
    timestamp: new Date(),
    text: comment,
  }, user.id);

  return NextResponse.json({ success: true });
}

import { NextRequest, NextResponse } from "next/server";
import { complaintService } from "@/services";
import { requireUser } from "@/lib/rbac";
import { addCommentSchema } from "@/validators";

export const runtime = "nodejs";

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser(request);
  const { id } = await params;

  try {
    const body = await request.json();
    const validatedData = addCommentSchema.parse({ ...body, complaintId: id });

    await complaintService.addComment(validatedData.complaintId, validatedData.text, user);
    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to add comment" },
      { status: 400 }
    );
  }
}

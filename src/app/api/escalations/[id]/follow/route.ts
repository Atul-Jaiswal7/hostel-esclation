import { NextRequest, NextResponse } from "next/server";
import { complaintService } from "@/services";
import { requireUser } from "@/lib/rbac";
import { followComplaintSchema } from "@/validators";

export const runtime = "nodejs";

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireUser(request);
    const { id } = await params;
    const validatedData = followComplaintSchema.parse({ complaintId: id });

    await complaintService.followComplaint(validatedData.complaintId, user.id, user.name);
    return NextResponse.json({ success: true });
  } catch (error) {
    const status = (error as Error & { status?: number }).status || 500;
    return NextResponse.json({ error: error instanceof Error ? error.message : "Failed to follow complaint" }, { status });
  }
}

export async function DELETE(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireUser(request);
    const { id } = await params;
    const validatedData = followComplaintSchema.parse({ complaintId: id });

    await complaintService.unfollowComplaint(validatedData.complaintId, user.id);
    return NextResponse.json({ success: true });
  } catch (error) {
    const status = (error as Error & { status?: number }).status || 500;
    return NextResponse.json({ error: error instanceof Error ? error.message : "Failed to unfollow complaint" }, { status });
  }
}

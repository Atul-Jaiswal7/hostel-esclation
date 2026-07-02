import { NextRequest, NextResponse } from "next/server";
import { addSetting, bootstrapDatabase, deleteSetting, listSettings, updateSetting } from "@/lib/backend";
import { requireRole } from "@/lib/rbac";

export const runtime = "nodejs";

export async function GET() {
  await bootstrapDatabase();
  return NextResponse.json({ settings: await listSettings() });
}

export async function POST(request: NextRequest) {
  await requireRole(request, ["admin"]);

  const { type, value } = await request.json();
  if (!type || !value) {
    return NextResponse.json({ error: "type and value are required" }, { status: 400 });
  }

  await addSetting(type, value);
  return NextResponse.json({ success: true });
}

export async function PUT(request: NextRequest) {
  await requireRole(request, ["admin"]);

  const { type, oldValue, newValue } = await request.json();
  if (!type || !oldValue || !newValue) {
    return NextResponse.json({ error: "type, oldValue, and newValue are required" }, { status: 400 });
  }

  await updateSetting(type, oldValue, newValue);
  return NextResponse.json({ success: true });
}

export async function DELETE(request: NextRequest) {
  await requireRole(request, ["admin"]);

  const { type, value } = await request.json();
  if (!type || !value) {
    return NextResponse.json({ error: "type and value are required" }, { status: 400 });
  }

  await deleteSetting(type, value);
  return NextResponse.json({ success: true });
}

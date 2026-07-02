import { NextRequest, NextResponse } from "next/server";
import { bootstrapDatabase, seedDatabaseData } from "@/lib/backend";
import { query, hashSecret, randomId } from "@/lib/postgres";
import { MOCK_EMPLOYEES, MOCK_ESCALATIONS, INITIAL_DEPARTMENTS, INITIAL_ROLES, INITIAL_STATUSES } from "@/lib/mock-data";
import crypto from "crypto";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  await bootstrapDatabase();

  const sessionCookie = request.cookies.get("escalation_session");
  if (!sessionCookie) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }

    const adminCheck = await query<{ is_admin: boolean }>(
    `
      SELECT u.is_admin
      FROM sessions s
      INNER JOIN users u ON u.id = s.user_id
      WHERE s.token_hash = $1 AND s.expires_at > NOW()
      LIMIT 1
    `,
    [crypto.createHash("sha256").update(sessionCookie.value).digest("hex")]
  );

  if (!adminCheck.rows[0]?.is_admin) {
    return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  }

  await seedDatabaseData();
  await query("DELETE FROM settings_items");

  const defaultSettings = [
    ...INITIAL_DEPARTMENTS.map((value) => ["departments", value]),
    ...INITIAL_STATUSES.map((value) => ["statuses", value]),
    ...INITIAL_ROLES.map((value) => ["roles", value]),
    ...["Hostel A", "Hostel B", "Hostel C", "Hostel D"].map((value) => ["hostels", value]),
    ...["LOW", "MEDIUM", "HIGH", "CRITICAL"].map((value) => ["priorities", value]),
  ] as Array<[string, string]>;
  for (const [category, value] of defaultSettings) {
    await query("INSERT INTO settings_items (category, value) VALUES ($1, $2)", [category, value]);
  }

  for (const employee of MOCK_EMPLOYEES) {
    if (employee.isAdmin) {
      continue;
    }
    const passwordHash = await hashSecret("Temp@12345");
    await query(
      `INSERT INTO users (id, email, name, password_hash, role, department, hostel, is_admin, is_active)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, TRUE)`,
      [
        randomId("user_"),
        employee.email,
        employee.name,
        passwordHash,
        employee.role,
        employee.department,
        (employee as any).hostel || null,
        Boolean(employee.isAdmin),
      ]
    );
  }

  const adminEmail = "admin@manit.ac.in";
  for (const escalation of MOCK_ESCALATIONS) {
    const supervisor = MOCK_EMPLOYEES.find((employee) => employee.department === escalation.department && employee.role === "supervisor");
    const teamMember = MOCK_EMPLOYEES.find((employee) => employee.department === escalation.department && employee.role === "team_member");

    await query(
      `INSERT INTO complaints (
        id, title, student_name, student_email, hostel_name, room_number, category, department,
        description, status, priority, assigned_external_vendor, created_by_email
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, NULL, $12)`,
      [
        randomId("cmp_"),
        escalation.title,
        escalation.studentName,
        escalation.studentEmail,
        escalation.hostelName,
        escalation.roomNumber,
        escalation.category,
        escalation.department,
        escalation.description,
        escalation.status,
        escalation.priority,
        adminEmail,
      ]
    );
  }

  return NextResponse.json({ success: true });
}

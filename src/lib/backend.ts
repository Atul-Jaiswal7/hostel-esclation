
import { NextRequest } from "next/server";
import {
  compareSecret,
  ensureSchema,
  generateResetToken,
  hashSecret,
  query,
  randomId,
  sha256,
  withTransaction,
} from "./postgres";
import type {
  Comment,
  ComplaintHistoryEntry,
  ComplaintPriority,
  ComplaintStatus,
  DashboardData,
  Employee,
  Escalation,
  SlaSettings,
  SchedulingWeights,
  Settings,
  UserRole,
  SlaStatus,
} from "@/types";
import { INITIAL_DEPARTMENTS, INITIAL_ROLES, INITIAL_STATUSES } from "./mock-data";

const SESSION_COOKIE = "escalation_session";
const ROLE_COOKIE = "escalation_role";
const SESSION_DAYS = 7;
const OPEN_STATUSES: ComplaintStatus[] = ["OPEN", "ASSIGNED", "IN_PROGRESS", "CANNOT_RESOLVE", "ESCALATED"];

export type SessionUser = Pick<Employee, "id" | "name" | "email" | "role" | "department" | "isAdmin" | "isActive"> & {
  hostel?: string | null;
  emailVerifiedAt?: Date | null;
};

export interface CreateEscalationInput {
  title: string;
  studentName: string;
  studentEmail: string;
  hostelName: string;
  roomNumber: string;
  department: string;
  category?: string;
  description: string;
  status?: ComplaintStatus;
  priority?: ComplaintPriority;
  assignedSupervisorId?: string | null;
  assignedTeamMemberId?: string | null;
  createdBy: string;
  createdByUserId?: string | null;
}

function normalizeRole(role: string | null | undefined): UserRole {
  const value = (role || "student").toLowerCase().replace(/\s+/g, "_");
  if (value === "cow") return "hostel_office";
  if (value === "team_member") return "team_member";
  if (value === "supervisor") return "supervisor";
  if (value === "hostel_office") return "hostel_office";
  if (value === "admin") return "admin";
  return "student";
}

function getRoleCookieValue(role: string) {
  return normalizeRole(role);
}

export function hasRole(user: SessionUser | null, roles: UserRole[]) {
  return Boolean(user && roles.includes(normalizeRole(user.role)));
}

export async function bootstrapDatabase() {
  await ensureSchema();

  const settingsResult = await query<{ count: string }>("SELECT COUNT(*)::text AS count FROM settings_items");
  if (Number(settingsResult.rows[0]?.count || 0) === 0) {
    const defaults = [
      ...INITIAL_DEPARTMENTS.map((value) => ["departments", value]),
      ...INITIAL_STATUSES.map((value) => ["statuses", value]),
      ...INITIAL_ROLES.map((value) => ["roles", value]),
      ...["Hostel A", "Hostel B", "Hostel C", "Hostel D"].map((value) => ["hostels", value]),
      ...["LOW", "MEDIUM", "HIGH", "CRITICAL"].map((value) => ["priorities", value]),
    ] as Array<[string, string]>;
    for (const [category, value] of defaults) {
      await query("INSERT INTO settings_items (category, value) VALUES ($1, $2) ON CONFLICT DO NOTHING", [category, value]);
    }
  }

  const adminResult = await query<{ count: string }>("SELECT COUNT(*)::text AS count FROM users");
  if (Number(adminResult.rows[0]?.count || 0) === 0) {
    const password = await hashSecret("Admin@123");
    await query(
      `INSERT INTO users (id, email, name, password_hash, role, department, hostel, is_admin, is_active, email_verified_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, TRUE, TRUE, NOW())`,
      [randomId("user_"), "admin@manit.ac.in", "Admin User", password, "admin", "Management", null]
    );
  }
}

export async function listSettings() {
  await bootstrapDatabase();
  const result = await query<{ category: string; value: string }>("SELECT category, value FROM settings_items ORDER BY category, value ASC");
  const settings = {
    departments: [] as string[],
    statuses: [] as string[],
    roles: [] as string[],
    hostels: [] as string[],
    priorities: [] as string[],
  };

  for (const row of result.rows) {
    if (row.category in settings) {
      settings[row.category as keyof typeof settings].push(row.value);
    }
  }

  return settings;
}

export async function getUserByEmail(email: string) {
  await bootstrapDatabase();
  const result = await query<any>("SELECT * FROM users WHERE lower(email) = lower($1) LIMIT 1", [email]);
  const row = result.rows[0];
  return row
    ? {
        ...row,
        role: normalizeRole(row.role),
      }
    : null;
}

export async function getUserById(id: string) {
  await bootstrapDatabase();
  const result = await query<any>("SELECT * FROM users WHERE id = $1 LIMIT 1", [id]);
  const row = result.rows[0];
  return row
    ? {
        ...row,
        role: normalizeRole(row.role),
      }
    : null;
}

export async function createSession(userId: string) {
  const token = randomId("sess_") + randomId();
  const tokenHash = sha256(token);
  const expiresAt = new Date(Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000);
  const sessionId = randomId("session_");

  await query("INSERT INTO sessions (id, user_id, token_hash, expires_at) VALUES ($1, $2, $3, $4)", [
    sessionId,
    userId,
    tokenHash,
    expiresAt,
  ]);

  return { token, expiresAt };
}

export async function getSessionUserFromRequest(request: NextRequest) {
  await bootstrapDatabase();
  const cookieValue = request.cookies.get(SESSION_COOKIE)?.value;
  if (!cookieValue) return null;

  const sessionHash = sha256(cookieValue);
  const result = await query<SessionUser>(
    `
      SELECT u.id, u.name, u.email, u.role, u.department, u.hostel, u.is_admin AS "isAdmin",
             u.is_active AS "isActive", u.email_verified_at AS "emailVerifiedAt"
      FROM sessions s
      INNER JOIN users u ON u.id = s.user_id
      WHERE s.token_hash = $1 AND s.expires_at > NOW() AND u.is_active = TRUE
      LIMIT 1
    `,
    [sessionHash]
  );

  const row = result.rows[0];
  return row ? { ...row, role: normalizeRole(row.role) } : null;
}

export async function destroySession(token: string) {
  await query("DELETE FROM sessions WHERE token_hash = $1", [sha256(token)]);
}

export function getSessionCookieOptions(token: string, expiresAt: Date) {
  return {
    name: SESSION_COOKIE,
    value: token,
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires: expiresAt,
  };
}

export function getRoleCookieOptions(role: string, expiresAt: Date) {
  return {
    name: ROLE_COOKIE,
    value: getRoleCookieValue(role),
    httpOnly: false,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires: expiresAt,
  };
}

export async function authenticate(email: string, password: string) {
  const user = await getUserByEmail(email);
  if (!user || !user.is_active) return null;
  const valid = await compareSecret(password, user.password_hash);
  if (!valid) return null;
  if (!user.email_verified_at) {
    throw new Error("Please verify your email with the OTP sent to your inbox before signing in.");
  }
  return user;
}

export function generateEmailOtp() {
  return String(Math.floor(100000 + Math.random() * 900000));
}

export function hashOtp(otp: string) {
  return sha256(otp.trim());
}

export async function saveVerificationOtp(email: string, otp: string) {
  const tokenHash = hashOtp(otp);
  const expiresAt = new Date(Date.now() + 15 * 60 * 1000);

  await query(
    `UPDATE users
     SET verification_token_hash = $1,
         verification_token_expires_at = $2,
         updated_at = NOW()
     WHERE lower(email) = lower($3)`,
    [tokenHash, expiresAt, email]
  );

  return { otp, expiresAt };
}

export async function verifyEmailOtp(email: string, otp: string) {
  const tokenHash = hashOtp(otp);
  const result = await query<{ id: string }>(
    `SELECT id FROM users
     WHERE lower(email) = lower($1)
       AND verification_token_hash = $2
       AND verification_token_expires_at > NOW()
     LIMIT 1`,
    [email, tokenHash]
  );

  const user = result.rows[0];
  if (!user) return false;

  await query(
    `UPDATE users
     SET email_verified_at = NOW(),
         verification_token_hash = NULL,
         verification_token_expires_at = NULL,
         updated_at = NOW()
     WHERE id = $1`,
    [user.id]
  );

  return true;
}

export async function createOrRefreshStudentAccount(input: {
  fullName: string;
  email: string;
  password: string;
}) {
  await bootstrapDatabase();

  const existing = await getUserByEmail(input.email);
  const passwordHash = await hashSecret(input.password);
  const verificationToken = generateEmailOtp();

  if (existing && existing.email_verified_at) {
    const error = new Error("An account with this email already exists. Please sign in instead.");
    (error as Error & { code?: string }).code = "ACCOUNT_EXISTS";
    throw error;
  }

  if (existing) {
    await query(
      `UPDATE users
       SET name = $1,
           password_hash = $2,
           role = 'student',
           department = 'General',
           hostel = NULL,
           is_admin = FALSE,
           is_active = TRUE,
           email_verified_at = NULL,
           verification_token_hash = $3,
           verification_token_expires_at = $4,
           updated_at = NOW()
       WHERE id = $5`,
      [input.fullName, passwordHash, hashOtp(verificationToken), new Date(Date.now() + 15 * 60 * 1000), existing.id]
    );
    return { userId: existing.id, otp: verificationToken, isNew: false };
  }

  const userId = randomId("user_");
  await query(
    `INSERT INTO users (
      id, email, name, password_hash, role, department, hostel, is_admin, is_active,
      email_verified_at, verification_token_hash, verification_token_expires_at
    ) VALUES ($1, $2, $3, $4, 'student', 'General', NULL, FALSE, TRUE, NULL, $5, $6)`,
    [userId, input.email, input.fullName, passwordHash, hashOtp(verificationToken), new Date(Date.now() + 15 * 60 * 1000)]
  );

  return { userId, otp: verificationToken, isNew: true };
}

export async function listEmployees() {
  await bootstrapDatabase();
  const result = await query<any>(
    `SELECT id, name, email, role, department, hostel, is_admin AS "isAdmin",
            is_active AS "isActive", created_at AS "createdAt"
     FROM users
     ORDER BY name ASC`
  );

  return result.rows.map((row: any) => ({
    ...row,
    role: normalizeRole(row.role),
    createdAt: row.createdAt ? new Date(row.createdAt) : undefined,
  })) as Employee[];
}

export async function addEmployeeRecord(input: {
  fullName: string;
  email: string;
  role?: string;
  department?: string;
  hostel?: string;
  isAdmin?: boolean;
}) {
  await bootstrapDatabase();
  const passwordHash = await hashSecret("Temp@12345");
  const id = randomId("user_");
  const role = input.isAdmin ? "admin" : normalizeRole(input.role);

  await query(
    `INSERT INTO users (id, email, name, password_hash, role, department, hostel, is_admin, is_active)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, TRUE)`,
    [id, input.email, input.fullName, passwordHash, role, input.isAdmin ? "Management" : input.department || "General", input.hostel || null, Boolean(input.isAdmin)]
  );

  return { id, email: input.email, tempPassword: "Temp@12345" };
}

export async function updateEmployeeRecord(
  employeeId: string,
  updates: Partial<Pick<Employee, "role" | "department" | "isActive">>
) {
  const payload = {
    ...updates,
    role: updates.role ? normalizeRole(updates.role) : undefined,
  };
  const keys = Object.keys(payload).filter((key) => payload[key as keyof typeof payload] !== undefined);
  if (!keys.length) return;
  const sets = keys.map((key, index) => `${sqlColumnName(key)} = $${index + 2}`).join(", ");
  const values = [employeeId, ...keys.map((key) => payload[key as keyof typeof payload])];
  await query(`UPDATE users SET ${sets}, updated_at = NOW() WHERE id = $1`, values);
}

export async function deleteEmployeeRecord(employeeId: string) {
  await query("DELETE FROM users WHERE id = $1", [employeeId]);
}

export async function setResetToken(email: string) {
  const token = generateResetToken();
  const tokenHash = sha256(token);
  const expiresAt = new Date(Date.now() + 60 * 60 * 1000);
  await query("UPDATE users SET reset_token_hash = $1, reset_token_expires_at = $2 WHERE lower(email) = lower($3)", [
    tokenHash,
    expiresAt,
    email,
  ]);
  return token;
}

export async function resetPasswordWithToken(token: string, password: string) {
  const tokenHash = sha256(token);
  const userResult = await query<{ id: string }>(
    `SELECT id FROM users WHERE reset_token_hash = $1 AND reset_token_expires_at > NOW() LIMIT 1`,
    [tokenHash]
  );
  const user = userResult.rows[0];
  if (!user) return false;

  await query(
    `UPDATE users SET password_hash = $1, reset_token_hash = NULL, reset_token_expires_at = NULL, updated_at = NOW() WHERE id = $2`,
    [await hashSecret(password), user.id]
  );
  return true;
}

function calculateSuggestedPriority(followerCount: number, createdAt: Date, currentPriority: ComplaintPriority): ComplaintPriority {
  const ageDays = Math.floor((Date.now() - createdAt.getTime()) / (1000 * 60 * 60 * 24));
  const levels: ComplaintPriority[] = ["LOW", "MEDIUM", "HIGH", "CRITICAL"];
  let suggested: ComplaintPriority = currentPriority;

  if (followerCount > 50) suggested = "CRITICAL";
  else if (followerCount > 20 && levels.indexOf(suggested) < levels.indexOf("HIGH")) suggested = "HIGH";

  if (ageDays > 7 && levels.indexOf(suggested) < levels.indexOf("CRITICAL")) {
    suggested = levels[Math.min(levels.indexOf(suggested) + 1, levels.length - 1)];
  }

  return suggested;
}

function mapComplaintRow(row: any, comments: Map<string, Comment[]>, history: Map<string, ComplaintHistoryEntry[]>) {
  const startDate = new Date(row.createdAt);
  return {
    id: row.id,
    title: row.title,
    studentName: row.studentName,
    studentEmail: row.studentEmail,
    hostelName: row.hostelName,
    roomNumber: row.roomNumber,
    startDate,
    endDate: row.closedAt ? new Date(row.closedAt) : row.resolvedAt ? new Date(row.resolvedAt) : null,
    department: row.department,
    category: row.category,
    description: row.description,
    status: row.status,
    priority: row.priority,
    assignedTo: row.supervisorName || null,
    assignedSupervisorId: row.assignedSupervisorId || null,
    assignedSupervisorEmail: row.supervisorEmail || null,
    hodEmail: row.supervisorEmail || null,
    assignedTeamMemberEmail: row.teamMemberEmail || null,
    assignedTeamMemberId: row.assignedTeamMemberId || null,
    assignedExternalVendor: row.assignedExternalVendor || null,
    history: comments.get(row.id) || [],
    auditTrail: history.get(row.id) || [],
    involvedUsers: row.involvedUsers || [],
    createdBy: row.createdByEmail,
    createdByUserId: row.createdByUserId || null,
    dedupeKey: row.dedupeKey,
    followerCount: Number(row.followerCount || 0),
    isFollowing: Boolean(row.isFollowing),
    suggestedPriority: calculateSuggestedPriority(Number(row.followerCount || 0), startDate, row.priority),
    cannotResolveReason: row.cannotResolveReason || null,
    suggestedAction: row.suggestedAction || null,
    cannotResolveAt: row.cannotResolveAt ? new Date(row.cannotResolveAt) : null,
    dueAt: row.dueAt ? new Date(row.dueAt) : null,
    slaStatus: row.slaStatus || null,
    scheduledOrder: row.scheduledOrder || null,
    estimatedArrivalAt: row.estimatedArrivalAt ? new Date(row.estimatedArrivalAt) : null,
  } as Escalation;
}

async function getComplaintCommentsMap() {
  const commentsResult = await query<any>(
    `SELECT id, complaint_id AS "complaintId", author, text, comment_type AS "type", created_at AS "createdAt"
     FROM complaint_comments
     ORDER BY created_at ASC`
  );
  const commentsByComplaint = new Map<string, Comment[]>();
  for (const row of commentsResult.rows) {
    const comment: Comment = {
      id: row.id,
      author: row.author,
      timestamp: new Date(row.createdAt),
      text: row.text,
      type: row.type,
    };
    const existing = commentsByComplaint.get(row.complaintId) || [];
    existing.push(comment);
    commentsByComplaint.set(row.complaintId, existing);
  }
  return commentsByComplaint;
}

async function getComplaintHistoryMap() {
  const historyResult = await query<any>(
    `SELECT id, complaint_id AS "complaintId", actor_user_id AS "actorUserId", actor_name AS "actorName",
            action, notes, old_value AS "oldValue", new_value AS "newValue", created_at AS "createdAt"
     FROM complaint_history
     ORDER BY created_at ASC`
  );
  const map = new Map<string, ComplaintHistoryEntry[]>();
  for (const row of historyResult.rows) {
    const item: ComplaintHistoryEntry = {
      id: row.id,
      complaintId: row.complaintId,
      actorUserId: row.actorUserId,
      actorName: row.actorName,
      action: row.action,
      notes: row.notes,
      oldValue: row.oldValue,
      newValue: row.newValue,
      createdAt: new Date(row.createdAt),
    };
    const existing = map.get(row.complaintId) || [];
    existing.push(item);
    map.set(row.complaintId, existing);
  }
  return map;
}

export async function listEscalations(user?: SessionUser | null) {
  await bootstrapDatabase();
  const params: unknown[] = [user?.id || null, user?.email || null, user?.role || null];

  const result = await query<any>(
    `SELECT c.id, c.title, c.student_name AS "studentName", c.student_email AS "studentEmail",
            c.hostel_name AS "hostelName", c.room_number AS "roomNumber", c.category, c.department,
            c.description, c.status, c.priority, c.dedupe_key AS "dedupeKey",
            c.assigned_supervisor_id AS "assignedSupervisorId", c.assigned_team_member_id AS "assignedTeamMemberId",
            c.assigned_external_vendor AS "assignedExternalVendor", c.created_by_user_id AS "createdByUserId",
            c.created_by_email AS "createdByEmail", c.cannot_resolve_reason AS "cannotResolveReason",
            c.suggested_action AS "suggestedAction", c.cannot_resolve_at AS "cannotResolveAt",
            c.escalated_at AS "escalatedAt", c.resolved_at AS "resolvedAt", c.closed_at AS "closedAt",
            c.due_at AS "dueAt", c.sla_status AS "slaStatus", c.scheduled_order AS "scheduledOrder",
            c.estimated_arrival_at AS "estimatedArrivalAt",
            c.created_at AS "createdAt", c.updated_at AS "updatedAt",
            su.name AS "supervisorName", su.email AS "supervisorEmail",
            tm.email AS "teamMemberEmail",
            COALESCE(f.followers, 0) AS "followerCount",
            COALESCE(fu.is_following, FALSE) AS "isFollowing",
            ARRAY_REMOVE(ARRAY[c.created_by_email, su.email, tm.email], NULL) AS "involvedUsers"
     FROM complaints c
     LEFT JOIN users su ON su.id = c.assigned_supervisor_id
     LEFT JOIN users tm ON tm.id = c.assigned_team_member_id
     LEFT JOIN (
       SELECT complaint_id, COUNT(*)::int AS followers
       FROM complaint_followers
       GROUP BY complaint_id
     ) f ON f.complaint_id = c.id
     LEFT JOIN (
       SELECT complaint_id, TRUE AS is_following
       FROM complaint_followers
       WHERE user_id = $1
     ) fu ON fu.complaint_id = c.id
     WHERE (
       $3 IS NULL
       OR lower($3) = 'admin'
       OR (lower($3) = 'student' AND (c.created_by_user_id = $1 OR c.student_email = $2 OR fu.is_following = TRUE))
       OR (lower($3) = 'team_member' AND c.assigned_team_member_id = $1)
       OR (lower($3) = 'supervisor' AND c.assigned_supervisor_id = $1)
       OR (lower($3) = 'hostel_office')
     )
     ORDER BY c.created_at DESC`,
    params
  );

  const commentsMap = await getComplaintCommentsMap();
  const historyMap = await getComplaintHistoryMap();
  return result.rows.map((row: any) => mapComplaintRow(row, commentsMap, historyMap));
}

export async function getEscalationById(id: string, user?: SessionUser | null) {
  const complaints = await listEscalations(user);
  return complaints.find((complaint) => complaint.id === id) || null;
}

export async function findDuplicateComplaints(input: Pick<CreateEscalationInput, "hostelName" | "category" | "title">) {
  await bootstrapDatabase();
  const result = await query<any>(
    `SELECT id, title, hostel_name AS "hostelName", category, status
     FROM complaints
     WHERE hostel_name = $1
       AND category = $2
       AND status = ANY($3::text[])
     ORDER BY created_at DESC
     LIMIT 10`,
    [input.hostelName, input.category, OPEN_STATUSES]
  );

  const normalizedTitle = normalizeText(input.title);
  return result.rows.filter((row: any) => similarityScore(normalizeText(row.title), normalizedTitle) >= 0.6);
}

export async function createEscalation(input: CreateEscalationInput) {
  await bootstrapDatabase();
  const id = randomId("cmp_");
  const category = input.category || input.department;
  const duplicateCandidates = await findDuplicateComplaints({
    hostelName: input.hostelName,
    category,
    title: input.title,
  });

  if (duplicateCandidates.length > 0) {
    const error = new Error("A similar complaint already exists.");
    (error as Error & { code?: string; duplicates?: any[] }).code = "DUPLICATE_COMPLAINT";
    (error as Error & { duplicates?: any[] }).duplicates = duplicateCandidates;
    throw error;
  }

  const dedupeKey = buildComplaintDedupeKey(input.hostelName, category, input.title);
  const status = input.status || "OPEN";
  const priority = input.priority || "MEDIUM";

  await withTransaction(async (client) => {
    await client.query(
      `INSERT INTO complaints (
        id, title, student_name, student_email, hostel_name, room_number, category, department, description,
        status, priority, dedupe_key, assigned_supervisor_id, assigned_team_member_id, created_by_user_id, created_by_email
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16)`,
      [
        id,
        input.title,
        input.studentName,
        input.studentEmail,
        input.hostelName,
        input.roomNumber,
        category,
        input.department,
        input.description,
        status,
        priority,
        dedupeKey,
        input.assignedSupervisorId || null,
        input.assignedTeamMemberId || null,
        input.createdByUserId || null,
        input.createdBy,
      ]
    );

    await insertHistory(client, {
      complaintId: id,
      actorUserId: input.createdByUserId || null,
      actorName: input.studentName,
      action: "CREATED",
      notes: input.title,
      newValue: status,
    });
  });

  return id;
}

export async function addEscalationComment(
  escalationId: string,
  comment: Omit<Comment, "id">,
  userId?: string | null
) {
  await withTransaction(async (client) => {
    await client.query(
      `INSERT INTO complaint_comments (id, complaint_id, user_id, author, text, comment_type, created_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7)`,
      [randomId("cmt_"), escalationId, userId || null, comment.author, comment.text, comment.type || "comment", comment.timestamp]
    );
    await insertHistory(client, {
      complaintId: escalationId,
      actorUserId: userId || null,
      actorName: comment.author,
      action: "COMMENT_ADDED",
      notes: comment.text,
    });
  });
}

export async function followComplaint(complaintId: string, user: SessionUser) {
  await withTransaction(async (client) => {
    await client.query(
      `INSERT INTO complaint_followers (complaint_id, user_id) VALUES ($1, $2) ON CONFLICT DO NOTHING`,
      [complaintId, user.id]
    );
    await insertHistory(client, {
      complaintId,
      actorUserId: user.id,
      actorName: user.name,
      action: "FOLLOWED",
      notes: `${user.name} followed this complaint.`,
    });
  });
}

export async function assignComplaint(input: {
  complaintId: string;
  actor: SessionUser;
  supervisorUserId?: string | null;
  teamMemberUserId?: string | null;
  assignmentType: "supervisor" | "team_member" | "external_vendor";
  externalVendor?: string | null;
  notes?: string | null;
}) {
  await withTransaction(async (client) => {
    const existing = await client.query<any>(
      `SELECT assigned_supervisor_id AS "assignedSupervisorId", assigned_team_member_id AS "assignedTeamMemberId"
       FROM complaints WHERE id = $1`,
      [input.complaintId]
    );
    const current = existing.rows[0];
    const isReassignment =
      (input.assignmentType === "supervisor" && current?.assignedSupervisorId && current.assignedSupervisorId !== input.supervisorUserId) ||
      (input.assignmentType === "team_member" && current?.assignedTeamMemberId && current.assignedTeamMemberId !== input.teamMemberUserId);

    await client.query(
      `UPDATE complaints
       SET assigned_supervisor_id = COALESCE($2, assigned_supervisor_id),
           assigned_team_member_id = CASE WHEN $3::text IS NOT NULL THEN $3 ELSE assigned_team_member_id END,
           assigned_external_vendor = CASE WHEN $4::text IS NOT NULL THEN $4 ELSE assigned_external_vendor END,
           status = CASE WHEN status = 'OPEN' THEN 'ASSIGNED' ELSE status END,
           updated_at = NOW()
       WHERE id = $1`,
      [input.complaintId, input.supervisorUserId || null, input.teamMemberUserId || null, input.externalVendor || null]
    );

    await client.query(`UPDATE complaint_assignments SET is_active = FALSE WHERE complaint_id = $1`, [input.complaintId]);
    await client.query(
      `INSERT INTO complaint_assignments (
        id, complaint_id, supervisor_user_id, team_member_user_id, assigned_by_user_id, assignment_type, notes
      ) VALUES ($1, $2, $3, $4, $5, $6, $7)`,
      [
        randomId("asg_"),
        input.complaintId,
        input.supervisorUserId || null,
        input.teamMemberUserId || null,
        input.actor.id,
        input.assignmentType,
        input.notes || null,
      ]
    );

    await insertHistory(client, {
      complaintId: input.complaintId,
      actorUserId: input.actor.id,
      actorName: input.actor.name,
      action: isReassignment ? "REASSIGNED" : "ASSIGNED",
      notes: input.notes || input.assignmentType,
      newValue: input.teamMemberUserId || input.supervisorUserId || input.externalVendor || null,
    });
  });
}

export async function updateComplaintPriority(complaintId: string, priority: ComplaintPriority, actor: SessionUser) {
  const existing = await query<any>(`SELECT priority FROM complaints WHERE id = $1`, [complaintId]);
  const previous = existing.rows[0]?.priority || null;

  await withTransaction(async (client) => {
    await client.query(`UPDATE complaints SET priority = $2, updated_at = NOW() WHERE id = $1`, [complaintId, priority]);
    await insertHistory(client, {
      complaintId,
      actorUserId: actor.id,
      actorName: actor.name,
      action: "PRIORITY_CHANGED",
      oldValue: previous,
      newValue: priority,
      notes: `Priority changed to ${priority}`,
    });
    await createNotificationsForFollowers(client, complaintId, "priority_changed", "Priority changed", `Complaint priority changed to ${priority}.`);
  });
}

export async function updateEscalationStatus(
  complaintId: string,
  input: {
    actor: SessionUser;
    status: ComplaintStatus;
    commentText?: string;
    workNote?: string;
    cannotResolveReason?: string;
    suggestedAction?: string;
  }
) {
  const existing = await query<any>(`SELECT status FROM complaints WHERE id = $1`, [complaintId]);
  const oldStatus = existing.rows[0]?.status || null;
  if (input.status === "CANNOT_RESOLVE" && (!input.cannotResolveReason || !input.suggestedAction)) {
    throw new Error("Reason and suggested action are required when marking a complaint as cannot resolve.");
  }

  await withTransaction(async (client) => {
    await client.query(
      `UPDATE complaints
       SET status = $2,
           cannot_resolve_reason = CASE WHEN $2 = 'CANNOT_RESOLVE' THEN $3 ELSE cannot_resolve_reason END,
           suggested_action = CASE WHEN $2 = 'CANNOT_RESOLVE' THEN $4 ELSE suggested_action END,
           cannot_resolve_at = CASE WHEN $2 = 'CANNOT_RESOLVE' THEN NOW() ELSE cannot_resolve_at END,
           escalated_at = CASE WHEN $2 = 'ESCALATED' THEN NOW() ELSE escalated_at END,
           resolved_at = CASE WHEN $2 = 'RESOLVED' THEN NOW() ELSE resolved_at END,
           closed_at = CASE WHEN $2 = 'CLOSED' THEN NOW() ELSE closed_at END,
           updated_at = NOW()
       WHERE id = $1`,
      [complaintId, input.status, input.cannotResolveReason || null, input.suggestedAction || null]
    );

    if (input.commentText) {
      await client.query(
        `INSERT INTO complaint_comments (id, complaint_id, user_id, author, text, comment_type)
         VALUES ($1, $2, $3, $4, $5, 'comment')`,
        [randomId("cmt_"), complaintId, input.actor.id, input.actor.email, input.commentText]
      );
    }

    if (input.workNote) {
      await client.query(
        `INSERT INTO complaint_comments (id, complaint_id, user_id, author, text, comment_type)
         VALUES ($1, $2, $3, $4, $5, 'work_note')`,
        [randomId("cmt_"), complaintId, input.actor.id, input.actor.email, input.workNote]
      );
    }

    await insertHistory(client, {
      complaintId,
      actorUserId: input.actor.id,
      actorName: input.actor.name,
      action:
        input.status === "CANNOT_RESOLVE"
          ? "CANNOT_RESOLVE"
          : input.status === "ESCALATED"
          ? "ESCALATED"
          : input.status === "RESOLVED"
          ? "RESOLVED"
          : input.status === "CLOSED"
          ? "CLOSED"
          : "STATUS_CHANGED",
      oldValue: oldStatus,
      newValue: input.status,
      notes: input.workNote || input.commentText || input.cannotResolveReason || null,
    });

    await createNotificationsForFollowers(client, complaintId, "status_changed", "Complaint updated", `Complaint status changed to ${input.status}.`);
    if (input.status === "CANNOT_RESOLVE") {
      await createNotificationsForAssignedSupervisor(client, complaintId, "cannot_resolve", "Cannot resolve reported", "A team member marked this complaint as cannot resolve.");
    }
  });
}

export async function addSetting(category: "departments" | "statuses" | "roles" | "hostels" | "priorities", value: string) {
  await query("INSERT INTO settings_items (category, value) VALUES ($1, $2) ON CONFLICT DO NOTHING", [category, value]);
}

export async function updateSetting(category: string, oldValue: string, newValue: string) {
  await query("UPDATE settings_items SET value = $1 WHERE category = $2 AND value = $3", [newValue, category, oldValue]);
}

export async function deleteSetting(category: string, value: string) {
  await query("DELETE FROM settings_items WHERE category = $1 AND value = $2", [category, value]);
}

export async function getDashboardData(user: SessionUser) {
  const complaints = await listEscalations(user);
  const mine = complaints.filter((item) => item.createdByUserId === user.id || item.studentEmail === user.email);
  const followed = complaints.filter((item) => item.isFollowing);
  const assigned = complaints.filter(
    (item) => item.assignedSupervisorId === user.id || item.assignedTeamMemberId === user.id
  );
  const escalated = complaints.filter((item) => item.status === "ESCALATED");
  const pending = complaints.filter((item) => OPEN_STATUSES.includes(item.status));

  const priorities = ["LOW", "MEDIUM", "HIGH", "CRITICAL"] as ComplaintPriority[];
  const priorityDistribution = priorities.map((priority) => ({
    label: priority,
    value: complaints.filter((item) => item.priority === priority).length,
  }));

  // Calculate SLA breaches
  const slaBreaches = complaints.filter((item) => item.slaStatus === "breached").length;
  const slaAtRisk = complaints.filter((item) => item.slaStatus === "at-risk").length;

  // Calculate travel time saved (estimated based on scheduled orders)
  const scheduledComplaints = complaints.filter((item) => item.scheduledOrder !== null);
  let travelTimeSaved = 0;
  if (scheduledComplaints.length > 1) {
    // Estimate: without optimization, travel would be random between hostels
    // With optimization, we use the calculated distances
    // This is a simplified calculation for demonstration
    const avgDistancePerStop = 2; // Average km between hostels
    const optimizedReduction = 0.3; // 30% reduction through optimization
    travelTimeSaved = Math.round(scheduledComplaints.length * avgDistancePerStop * 12 * optimizedReduction); // 12 min per km
  }

  const systemAnalytics = [
    { label: "Total Complaints", value: complaints.length },
    { label: "Open Complaints", value: pending.length },
    { label: "Followers", value: complaints.reduce((sum, item) => sum + item.followerCount, 0) },
    { label: "SLA Breaches", value: slaBreaches },
    { label: "SLA At Risk", value: slaAtRisk },
    { label: "Travel Time Saved (min)", value: travelTimeSaved },
  ];

  const complaintTrends = INITIAL_STATUSES.map((status) => ({
    label: status,
    value: complaints.filter((item) => item.status === status).length,
  }));

  return {
    myComplaints: mine,
    followedComplaints: followed,
    assignedComplaints: assigned,
    escalatedComplaints: escalated,
    pendingComplaints: pending,
    priorityDistribution,
    systemAnalytics,
    complaintTrends,
  } satisfies DashboardData;
}

function sqlColumnName(key: string) {
  const mapping: Record<string, string> = {
    role: "role",
    department: "department",
    isActive: "is_active",
    isAdmin: "is_admin",
  };
  return mapping[key] || key;
}

function buildComplaintDedupeKey(hostelName: string, category: string, title: string) {
  return sha256([hostelName.trim().toLowerCase(), category.trim().toLowerCase(), normalizeText(title)].join("|"));
}

function normalizeText(value: string) {
  return value.trim().toLowerCase().replace(/[^a-z0-9\s]/g, "").replace(/\s+/g, " ");
}

function similarityScore(a: string, b: string) {
  const tokensA = new Set(a.split(" ").filter(Boolean));
  const tokensB = new Set(b.split(" ").filter(Boolean));
  const intersection = [...tokensA].filter((token) => tokensB.has(token)).length;
  const union = new Set([...tokensA, ...tokensB]).size || 1;
  return intersection / union;
}

async function insertHistory(
  client: { query: (text: string, params?: unknown[]) => Promise<any> },
  input: {
    complaintId: string;
    actorUserId: string | null;
    actorName: string;
    action: ComplaintHistoryEntry["action"];
    notes?: string | null;
    oldValue?: string | null;
    newValue?: string | null;
  }
) {
  await client.query(
    `INSERT INTO complaint_history (id, complaint_id, actor_user_id, actor_name, action, notes, old_value, new_value)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
    [
      randomId("hst_"),
      input.complaintId,
      input.actorUserId,
      input.actorName,
      input.action,
      input.notes || null,
      input.oldValue || null,
      input.newValue || null,
    ]
  );
}

// SLA and Scheduling Functions
export async function getSlaSettings(): Promise<SlaSettings> {
  await bootstrapDatabase();
  const defaultSettings: SlaSettings = {
    LOW: 168, // 7 days in hours
    MEDIUM: 72, // 3 days in hours
    HIGH: 24, // 24 hours
    CRITICAL: 4, // 4 hours
  };

  try {
    const result = await query<{ category: string; value: string }>(
      `SELECT category, value FROM settings_items WHERE category = 'sla_hours'`
    );
    
    if (result.rows.length === 0) {
      // Initialize default SLA settings
      for (const [priority, hours] of Object.entries(defaultSettings)) {
        await query(
          `INSERT INTO settings_items (category, value) VALUES ($1, $2) ON CONFLICT DO NOTHING`,
          [`sla_hours`, JSON.stringify({ priority, hours })]
        );
      }
      return defaultSettings;
    }

    // Parse stored settings
    const settings: SlaSettings = { ...defaultSettings };
    for (const row of result.rows) {
      try {
        const parsed = JSON.parse(row.value);
        if (parsed.priority && parsed.hours) {
          settings[parsed.priority as keyof SlaSettings] = parsed.hours;
        }
      } catch (e) {
        console.error('Failed to parse SLA setting:', row.value);
      }
    }
    return settings;
  } catch (error) {
    console.error('Error fetching SLA settings:', error);
    return defaultSettings;
  }
}

export async function updateSlaSettings(settings: SlaSettings): Promise<void> {
  await bootstrapDatabase();
  await withTransaction(async (client) => {
    // Clear existing SLA settings
    await client.query(`DELETE FROM settings_items WHERE category = 'sla_hours'`);
    
    // Insert new settings
    for (const [priority, hours] of Object.entries(settings)) {
      await client.query(
        `INSERT INTO settings_items (category, value) VALUES ($1, $2)`,
        ['sla_hours', JSON.stringify({ priority, hours })]
      );
    }
  });
}

export async function getSchedulingWeights(): Promise<SchedulingWeights> {
  await bootstrapDatabase();
  const defaultWeights: SchedulingWeights = {
    priority: 10,
    travel: 1,
    urgency: 5,
  };

  try {
    const result = await query<{ category: string; value: string }>(
      `SELECT category, value FROM settings_items WHERE category = 'scheduling_weights'`
    );
    
    if (result.rows.length === 0) {
      // Initialize default scheduling weights
      for (const [weight, value] of Object.entries(defaultWeights)) {
        await query(
          `INSERT INTO settings_items (category, value) VALUES ($1, $2) ON CONFLICT DO NOTHING`,
          ['scheduling_weights', JSON.stringify({ weight, value })]
        );
      }
      return defaultWeights;
    }

    // Parse stored weights
    const weights: SchedulingWeights = { ...defaultWeights };
    for (const row of result.rows) {
      try {
        const parsed = JSON.parse(row.value);
        if (parsed.weight && parsed.value !== undefined) {
          weights[parsed.weight as keyof SchedulingWeights] = parsed.value;
        }
      } catch (e) {
        console.error('Failed to parse scheduling weight:', row.value);
      }
    }
    return weights;
  } catch (error) {
    console.error('Error fetching scheduling weights:', error);
    return defaultWeights;
  }
}

export async function updateSchedulingWeights(weights: SchedulingWeights): Promise<void> {
  await bootstrapDatabase();
  await withTransaction(async (client) => {
    // Clear existing scheduling weights
    await client.query(`DELETE FROM settings_items WHERE category = 'scheduling_weights'`);
    
    // Insert new weights
    for (const [weight, value] of Object.entries(weights)) {
      await client.query(
        `INSERT INTO settings_items (category, value) VALUES ($1, $2)`,
        ['scheduling_weights', JSON.stringify({ weight, value })]
      );
    }
  });
}

export function calculateDueDate(priority: ComplaintPriority, createdAt: Date): Date {
  const slaHours: Record<ComplaintPriority, number> = {
    LOW: 168, // 7 days
    MEDIUM: 72, // 3 days
    HIGH: 24, // 24 hours
    CRITICAL: 4, // 4 hours
  };
  
  const hours = slaHours[priority] || 72;
  return new Date(createdAt.getTime() + hours * 60 * 60 * 1000);
}

export function calculateSlaStatus(dueDate: Date, currentDate: Date = new Date()): SlaStatus {
  const timeUntilDue = dueDate.getTime() - currentDate.getTime();
  const hoursUntilDue = timeUntilDue / (1000 * 60 * 60);
  
  if (hoursUntilDue < 0) {
    return 'breached';
  } else if (hoursUntilDue < 24) {
    return 'at-risk';
  } else {
    return 'on-track';
  }
}

export async function updateComplaintDueDate(complaintId: string, priority: ComplaintPriority, actor: SessionUser): Promise<void> {
  const existing = await query<any>(`SELECT created_at FROM complaints WHERE id = $1`, [complaintId]);
  const complaint = existing.rows[0];
  
  if (!complaint) {
    throw new Error('Complaint not found');
  }

  const createdAt = new Date(complaint.created_at);
  const dueDate = calculateDueDate(priority, createdAt);
  const slaStatus = calculateSlaStatus(dueDate);

  await withTransaction(async (client) => {
    await client.query(
      `UPDATE complaints SET due_at = $2, sla_status = $3, updated_at = NOW() WHERE id = $1`,
      [complaintId, dueDate, slaStatus]
    );
    
    await insertHistory(client, {
      complaintId,
      actorUserId: actor.id,
      actorName: actor.name,
      action: "PRIORITY_CHANGED",
      notes: `Due date set to ${dueDate.toISOString()} with SLA status: ${slaStatus}`,
      newValue: priority,
    });
  });
}

async function createNotificationsForFollowers(
  client: { query: (text: string, params?: unknown[]) => Promise<any> },
  complaintId: string,
  type: string,
  title: string,
  message: string
) {
  await client.query(
    `INSERT INTO notifications (id, user_id, complaint_id, type, title, message)
     SELECT gen_random_uuid()::text, cf.user_id, cf.complaint_id, $2, $3, $4
     FROM complaint_followers cf
     WHERE cf.complaint_id = $1`,
    [complaintId, type, title, message]
  ).catch(async () => {
    const followers = await client.query(`SELECT user_id FROM complaint_followers WHERE complaint_id = $1`, [complaintId]);
    for (const row of followers.rows) {
      await client.query(
        `INSERT INTO notifications (id, user_id, complaint_id, type, title, message) VALUES ($1, $2, $3, $4, $5, $6)`,
        [randomId("ntf_"), row.user_id, complaintId, type, title, message]
      );
    }
  });
}

async function createNotificationsForAssignedSupervisor(
  client: { query: (text: string, params?: unknown[]) => Promise<any> },
  complaintId: string,
  type: string,
  title: string,
  message: string
) {
  const result = await client.query(`SELECT assigned_supervisor_id AS "supervisorId" FROM complaints WHERE id = $1`, [complaintId]);
  const supervisorId = result.rows[0]?.supervisorId;
  if (!supervisorId) return;
  await client.query(
    `INSERT INTO notifications (id, user_id, complaint_id, type, title, message) VALUES ($1, $2, $3, $4, $5, $6)`,
    [randomId("ntf_"), supervisorId, complaintId, type, title, message]
  );
}

export async function seedDatabaseData() {
  await bootstrapDatabase();
  return withTransaction(async (client) => {
    await client.query("DELETE FROM notifications");
    await client.query("DELETE FROM complaint_history");
    await client.query("DELETE FROM complaint_comments");
    await client.query("DELETE FROM complaint_followers");
    await client.query("DELETE FROM complaint_assignments");
    await client.query("DELETE FROM complaints");
    await client.query("DELETE FROM users WHERE email <> $1", ["admin@manit.ac.in"]);
  });
}

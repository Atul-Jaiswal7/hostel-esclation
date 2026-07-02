import { Pool, type PoolClient, type QueryResultRow } from "pg";
import crypto from "crypto";
import bcrypt from "bcryptjs";

const globalForPostgres = globalThis as unknown as {
  pool?: Pool;
  schemaReady?: Promise<void>;
};

function getDatabaseUrl() {
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) {
    throw new Error("DATABASE_URL is not set");
  }
  return databaseUrl;
}

export function getPool() {
  if (!globalForPostgres.pool) {
    globalForPostgres.pool = new Pool({
      connectionString: getDatabaseUrl(),
      ssl: process.env.PGSSLMODE === "require" ? { rejectUnauthorized: false } : undefined,
    });
  }

  return globalForPostgres.pool;
}

export async function query<T extends QueryResultRow = any>(text: string, params: unknown[] = []) {
  const pool = getPool();
  return pool.query<T>(text, params);
}

export async function withTransaction<T>(runner: (client: PoolClient) => Promise<T>) {
  const pool = getPool();
  const client = await pool.connect();

  try {
    await client.query("BEGIN");
    const result = await runner(client);
    await client.query("COMMIT");
    return result;
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

export async function ensureSchema() {
  if (!globalForPostgres.schemaReady) {
    globalForPostgres.schemaReady = (async () => {
      await query(`
        CREATE TABLE IF NOT EXISTS users (
          id TEXT PRIMARY KEY,
          email TEXT NOT NULL UNIQUE,
          name TEXT NOT NULL,
          password_hash TEXT NOT NULL,
          role TEXT NOT NULL DEFAULT 'student',
          department TEXT NOT NULL DEFAULT 'General',
          hostel TEXT,
          is_admin BOOLEAN NOT NULL DEFAULT FALSE,
          is_active BOOLEAN NOT NULL DEFAULT TRUE,
          email_verified_at TIMESTAMPTZ,
          verification_token_hash TEXT,
          verification_token_expires_at TIMESTAMPTZ,
          reset_token_hash TEXT,
          reset_token_expires_at TIMESTAMPTZ,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );

        CREATE TABLE IF NOT EXISTS sessions (
          id TEXT PRIMARY KEY,
          user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
          token_hash TEXT NOT NULL UNIQUE,
          expires_at TIMESTAMPTZ NOT NULL,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );

        CREATE TABLE IF NOT EXISTS settings_items (
          id SERIAL PRIMARY KEY,
          category TEXT NOT NULL,
          value TEXT NOT NULL,
          UNIQUE(category, value)
        );

        CREATE TABLE IF NOT EXISTS complaints (
          id TEXT PRIMARY KEY,
          title TEXT NOT NULL,
          student_name TEXT NOT NULL,
          student_email TEXT NOT NULL,
          hostel_name TEXT NOT NULL,
          room_number TEXT NOT NULL,
          category TEXT NOT NULL,
          department TEXT NOT NULL,
          description TEXT NOT NULL,
          status TEXT NOT NULL DEFAULT 'OPEN',
          priority TEXT NOT NULL DEFAULT 'MEDIUM',
          dedupe_key TEXT,
          assigned_supervisor_id TEXT REFERENCES users(id) ON DELETE SET NULL,
          assigned_team_member_id TEXT REFERENCES users(id) ON DELETE SET NULL,
          assigned_external_vendor TEXT,
          created_by_user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
          created_by_email TEXT NOT NULL,
          cannot_resolve_reason TEXT,
          suggested_action TEXT,
          cannot_resolve_at TIMESTAMPTZ,
          escalated_at TIMESTAMPTZ,
          resolved_at TIMESTAMPTZ,
          closed_at TIMESTAMPTZ,
          due_at TIMESTAMPTZ,
          sla_status TEXT,
          scheduled_order INTEGER,
          estimated_arrival_at TIMESTAMPTZ,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );

        CREATE TABLE IF NOT EXISTS complaint_assignments (
          id TEXT PRIMARY KEY,
          complaint_id TEXT NOT NULL REFERENCES complaints(id) ON DELETE CASCADE,
          supervisor_user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
          team_member_user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
          assigned_by_user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
          assignment_type TEXT NOT NULL,
          is_active BOOLEAN NOT NULL DEFAULT TRUE,
          notes TEXT,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );

        CREATE TABLE IF NOT EXISTS complaint_followers (
          complaint_id TEXT NOT NULL REFERENCES complaints(id) ON DELETE CASCADE,
          user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
          followed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          PRIMARY KEY (complaint_id, user_id)
        );

        CREATE TABLE IF NOT EXISTS complaint_comments (
          id TEXT PRIMARY KEY,
          complaint_id TEXT NOT NULL REFERENCES complaints(id) ON DELETE CASCADE,
          user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
          author TEXT NOT NULL,
          text TEXT NOT NULL,
          comment_type TEXT NOT NULL DEFAULT 'comment',
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );

        CREATE TABLE IF NOT EXISTS complaint_history (
          id TEXT PRIMARY KEY,
          complaint_id TEXT NOT NULL REFERENCES complaints(id) ON DELETE CASCADE,
          actor_user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
          actor_name TEXT NOT NULL,
          action TEXT NOT NULL,
          notes TEXT,
          old_value TEXT,
          new_value TEXT,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );

        CREATE TABLE IF NOT EXISTS notifications (
          id TEXT PRIMARY KEY,
          user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
          complaint_id TEXT REFERENCES complaints(id) ON DELETE CASCADE,
          type TEXT NOT NULL,
          title TEXT NOT NULL,
          message TEXT NOT NULL,
          read_at TIMESTAMPTZ,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );

        CREATE TABLE IF NOT EXISTS hostel_distances (
          id TEXT PRIMARY KEY,
          hostel_a TEXT NOT NULL,
          hostel_b TEXT NOT NULL,
          distance_km NUMERIC NOT NULL,
          avg_travel_minutes INTEGER,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          UNIQUE(hostel_a, hostel_b)
        );
      `);

      await query(`ALTER TABLE users ADD COLUMN IF NOT EXISTS email_verified_at TIMESTAMPTZ`);
      await query(`ALTER TABLE users ADD COLUMN IF NOT EXISTS verification_token_hash TEXT`);
      await query(`ALTER TABLE users ADD COLUMN IF NOT EXISTS verification_token_expires_at TIMESTAMPTZ`);
      await query(`ALTER TABLE users ADD COLUMN IF NOT EXISTS reset_token_hash TEXT`);
      await query(`ALTER TABLE users ADD COLUMN IF NOT EXISTS reset_token_expires_at TIMESTAMPTZ`);

      await query(`ALTER TABLE complaints ADD COLUMN IF NOT EXISTS due_at TIMESTAMPTZ`);
      await query(`ALTER TABLE complaints ADD COLUMN IF NOT EXISTS sla_status TEXT`);
      await query(`ALTER TABLE complaints ADD COLUMN IF NOT EXISTS scheduled_order INTEGER`);
      await query(`ALTER TABLE complaints ADD COLUMN IF NOT EXISTS estimated_arrival_at TIMESTAMPTZ`);

      await query(`ALTER TABLE users ALTER COLUMN role SET DEFAULT 'student'`);
      await query(`UPDATE users SET role = lower(replace(role, ' ', '_')) WHERE role <> lower(replace(role, ' ', '_'))`);
      await query(`UPDATE users SET role = 'hostel_office' WHERE role = 'cow'`);
      await query(`UPDATE users SET role = 'team_member' WHERE role = 'team_member' OR role = 'team_member'`);
      await query(`UPDATE users SET role = 'supervisor' WHERE role = 'supervisor'`);
      await query(`UPDATE users SET role = 'student' WHERE role = 'student' OR role = 'employee'`);
      await query(`UPDATE users SET role = 'admin' WHERE is_admin = TRUE`);

      await query(`CREATE INDEX IF NOT EXISTS idx_sessions_user_id ON sessions(user_id)`);
      await query(`CREATE INDEX IF NOT EXISTS idx_sessions_token_hash ON sessions(token_hash)`);
      await query(`CREATE INDEX IF NOT EXISTS idx_complaints_status ON complaints(status)`);
      await query(`CREATE INDEX IF NOT EXISTS idx_complaints_priority ON complaints(priority)`);
      await query(`CREATE INDEX IF NOT EXISTS idx_complaints_hostel_category ON complaints(hostel_name, category)`);
      await query(`CREATE INDEX IF NOT EXISTS idx_complaints_created_by ON complaints(created_by_user_id)`);
      await query(`CREATE INDEX IF NOT EXISTS idx_complaints_supervisor ON complaints(assigned_supervisor_id)`);
      await query(`CREATE INDEX IF NOT EXISTS idx_complaints_team_member ON complaints(assigned_team_member_id)`);
      await query(`CREATE INDEX IF NOT EXISTS idx_complaint_assignments_complaint ON complaint_assignments(complaint_id, is_active)`);
      await query(`CREATE INDEX IF NOT EXISTS idx_complaint_comments_complaint ON complaint_comments(complaint_id, created_at)`);
      await query(`CREATE INDEX IF NOT EXISTS idx_complaint_history_complaint ON complaint_history(complaint_id, created_at)`);
      await query(`CREATE INDEX IF NOT EXISTS idx_notifications_user ON notifications(user_id, read_at, created_at)`);
      await query(`CREATE INDEX IF NOT EXISTS idx_complaints_team_member_due ON complaints(assigned_team_member_id, due_at)`);
      await query(`CREATE INDEX IF NOT EXISTS idx_complaints_priority_status ON complaints(priority, status)`);
      await query(`CREATE INDEX IF NOT EXISTS idx_hostel_distances_hostels ON hostel_distances(hostel_a, hostel_b)`);
      await query(`
        CREATE UNIQUE INDEX IF NOT EXISTS idx_complaints_dedupe_key_open
        ON complaints(dedupe_key)
        WHERE dedupe_key IS NOT NULL AND status NOT IN ('RESOLVED', 'CLOSED')
      `);
    })();
  }

  await globalForPostgres.schemaReady;
}

export function randomId(prefix = "") {
  return `${prefix}${crypto.randomUUID()}`;
}

export async function hashSecret(secret: string) {
  return bcrypt.hash(secret, 12);
}

export async function compareSecret(secret: string, hash: string) {
  return bcrypt.compare(secret, hash);
}

export function sha256(value: string) {
  return crypto.createHash("sha256").update(value).digest("hex");
}

export function generateResetToken() {
  return crypto.randomBytes(32).toString("hex");
}

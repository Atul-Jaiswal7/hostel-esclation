import { eq, and, desc, gt, lt } from 'drizzle-orm';
import { getDb } from '@/db';
import { users, sessions, type User, type NewUser, type Session, type NewSession } from '@/db/schema';

export class UserRepository {
  private db = getDb();

  async findById(id: string): Promise<User | null> {
    const result = await this.db.select().from(users).where(eq(users.id, id)).limit(1);
    return result[0] || null;
  }

  async findByEmail(email: string): Promise<User | null> {
    const result = await this.db
      .select()
      .from(users)
      .where(eq(users.email, email.toLowerCase()))
      .limit(1);
    return result[0] || null;
  }

  async create(data: NewUser): Promise<User> {
    const result = await this.db.insert(users).values(data).returning();
    return result[0];
  }

  async update(id: string, data: Partial<NewUser>): Promise<User | null> {
    const result = await this.db
      .update(users)
      .set({ ...data, updatedAt: new Date() })
      .where(eq(users.id, id))
      .returning();
    return result[0] || null;
  }

  async delete(id: string): Promise<void> {
    await this.db.delete(users).where(eq(users.id, id));
  }

  async listAll(): Promise<User[]> {
    return this.db.select().from(users).orderBy(desc(users.createdAt));
  }

  async findByRole(role: string): Promise<User[]> {
    return this.db.select().from(users).where(eq(users.role, role)).orderBy(desc(users.createdAt));
  }

  async findByDepartment(department: string): Promise<User[]> {
    return this.db.select().from(users).where(eq(users.department, department)).orderBy(desc(users.createdAt));
  }

  async findByRoleAndDepartment(role: string, department: string): Promise<User[]> {
    return this.db
      .select()
      .from(users)
      .where(and(eq(users.role, role), eq(users.department, department)))
      .orderBy(desc(users.createdAt));
  }

  async findActiveSupervisorByDepartment(department: string): Promise<User | null> {
    const result = await this.db
      .select()
      .from(users)
      .where(and(eq(users.role, 'supervisor'), eq(users.department, department), eq(users.isActive, true)))
      .limit(1);
    return result[0] || null;
  }

  async findTeamMembersByDepartment(department: string): Promise<User[]> {
    return this.db
      .select()
      .from(users)
      .where(and(eq(users.role, 'team_member'), eq(users.department, department), eq(users.isActive, true)))
      .orderBy(desc(users.createdAt));
  }

  // Session methods
  async createSession(data: NewSession): Promise<Session> {
    const result = await this.db.insert(sessions).values(data).returning();
    return result[0];
  }

  async findSessionByTokenHash(tokenHash: string): Promise<Session | null> {
    const result = await this.db
      .select()
      .from(sessions)
      .where(and(eq(sessions.tokenHash, tokenHash), gt(sessions.expiresAt, new Date())))
      .limit(1);
    return result[0] || null;
  }

  async deleteSessionByTokenHash(tokenHash: string): Promise<void> {
    await this.db.delete(sessions).where(eq(sessions.tokenHash, tokenHash));
  }

  async deleteAllUserSessions(userId: string): Promise<void> {
    await this.db.delete(sessions).where(eq(sessions.userId, userId));
  }

  async cleanupExpiredSessions(): Promise<void> {
    await this.db.delete(sessions).where(lt(sessions.expiresAt, new Date()));
  }
}

export const userRepository = new UserRepository();

import { eq, and, desc, inArray, isNull, or, sql } from 'drizzle-orm';
import { getDb } from '@/db';
import { 
  complaints, 
  complaintAssignments, 
  complaintComments, 
  complaintHistory, 
  complaintFollowers,
  users,
  type Complaint, 
  type NewComplaint, 
  type ComplaintAssignment, 
  type NewComplaintAssignment,
  type ComplaintComment,
  type NewComplaintComment,
  type ComplaintHistory,
  type NewComplaintHistory
} from '@/db/schema';

export class ComplaintRepository {
  private db = getDb();

  async findById(id: string): Promise<Complaint | null> {
    const result = await this.db.select().from(complaints).where(eq(complaints.id, id)).limit(1);
    return result[0] || null;
  }

  async create(data: NewComplaint): Promise<Complaint> {
    const result = await this.db.insert(complaints).values(data).returning();
    return result[0];
  }

  async update(id: string, data: Partial<NewComplaint>): Promise<Complaint | null> {
    const result = await this.db
      .update(complaints)
      .set({ ...data, updatedAt: new Date() })
      .where(eq(complaints.id, id))
      .returning();
    return result[0] || null;
  }

  async delete(id: string): Promise<void> {
    await this.db.delete(complaints).where(eq(complaints.id, id));
  }

  async findByDedupeKey(dedupeKey: string): Promise<Complaint[]> {
    return this.db
      .select()
      .from(complaints)
      .where(and(
        eq(complaints.dedupeKey, dedupeKey),
        sql`${complaints.status} NOT IN ('RESOLVED', 'CLOSED')`
      ))
      .orderBy(desc(complaints.createdAt));
  }

  async findByStudentEmail(email: string): Promise<Complaint[]> {
    return this.db
      .select()
      .from(complaints)
      .where(eq(complaints.studentEmail, email.toLowerCase()))
      .orderBy(desc(complaints.createdAt));
  }

  async findByCreatedByUserId(userId: string): Promise<Complaint[]> {
    return this.db
      .select()
      .from(complaints)
      .where(eq(complaints.createdByUserId, userId))
      .orderBy(desc(complaints.createdAt));
  }

  async findByAssignedSupervisorId(supervisorId: string): Promise<Complaint[]> {
    return this.db
      .select()
      .from(complaints)
      .where(eq(complaints.assignedSupervisorId, supervisorId))
      .orderBy(desc(complaints.createdAt));
  }

  async findByAssignedTeamMemberId(teamMemberId: string): Promise<Complaint[]> {
    return this.db
      .select()
      .from(complaints)
      .where(eq(complaints.assignedTeamMemberId, teamMemberId))
      .orderBy(desc(complaints.createdAt));
  }

  async findByStatus(status: string): Promise<Complaint[]> {
    return this.db
      .select()
      .from(complaints)
      .where(eq(complaints.status, status))
      .orderBy(desc(complaints.createdAt));
  }

  async findByStatuses(statuses: string[]): Promise<Complaint[]> {
    return this.db
      .select()
      .from(complaints)
      .where(inArray(complaints.status, statuses))
      .orderBy(desc(complaints.createdAt));
  }

  async findByDepartment(department: string): Promise<Complaint[]> {
    return this.db
      .select()
      .from(complaints)
      .where(eq(complaints.department, department))
      .orderBy(desc(complaints.createdAt));
  }

  async findByHostel(hostelName: string): Promise<Complaint[]> {
    return this.db
      .select()
      .from(complaints)
      .where(eq(complaints.hostelName, hostelName))
      .orderBy(desc(complaints.createdAt));
  }

  async findByPriority(priority: string): Promise<Complaint[]> {
    return this.db
      .select()
      .from(complaints)
      .where(eq(complaints.priority, priority))
      .orderBy(desc(complaints.createdAt));
  }

  async findOverdue(): Promise<Complaint[]> {
    return this.db
      .select()
      .from(complaints)
      .where(and(
        sql`${complaints.dueAt} < NOW()`,
        sql`${complaints.status} NOT IN ('RESOLVED', 'CLOSED')`
      ))
      .orderBy(complaints.dueAt);
  }

  async findPendingMoreThanDays(days: number): Promise<Complaint[]> {
    const cutoffDate = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
    return this.db
      .select()
      .from(complaints)
      .where(and(
        sql`${complaints.createdAt} < ${cutoffDate}`,
        sql`${complaints.status} NOT IN ('RESOLVED', 'CLOSED')`
      ))
      .orderBy(complaints.createdAt);
  }

  async listAll(limit = 100, offset = 0): Promise<Complaint[]> {
    return this.db
      .select()
      .from(complaints)
      .orderBy(desc(complaints.createdAt))
      .limit(limit)
      .offset(offset);
  }

  async getActiveComplaintsCount(): Promise<number> {
    const result = await this.db
      .select({ count: sql<number>`count(*)` })
      .from(complaints)
      .where(sql`${complaints.status} NOT IN ('RESOLVED', 'CLOSED')`);
    return result[0]?.count || 0;
  }

  async getComplaintsCountInLastDays(days: number): Promise<number> {
    const cutoffDate = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
    const result = await this.db
      .select({ count: sql<number>`count(*)` })
      .from(complaints)
      .where(sql`${complaints.createdAt} >= ${cutoffDate}`);
    return result[0]?.count || 0;
  }

  async getResolvedTodayCount(): Promise<number> {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const result = await this.db
      .select({ count: sql<number>`count(*)` })
      .from(complaints)
      .where(and(
        eq(complaints.status, 'RESOLVED'),
        sql`${complaints.resolvedAt} >= ${today}`
      ));
    return result[0]?.count || 0;
  }

  async getDepartmentWiseActiveCounts(): Promise<{ department: string; count: number }[]> {
    const result = await this.db
      .select({
        department: complaints.department,
        count: sql<number>`count(*)`,
      })
      .from(complaints)
      .where(sql`${complaints.status} NOT IN ('RESOLVED', 'CLOSED')`)
      .groupBy(complaints.department);
    return result;
  }

  async getDepartmentComplaintsResolvedToday(department: string): Promise<number> {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const result = await this.db
      .select({ count: sql<number>`count(*)` })
      .from(complaints)
      .where(and(
        eq(complaints.department, department),
        eq(complaints.status, 'RESOLVED'),
        sql`${complaints.resolvedAt} >= ${today}`
      ));
    return result[0]?.count || 0;
  }

  async getDepartmentComplaintsInLastDays(department: string, days: number): Promise<number> {
    const cutoffDate = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
    const result = await this.db
      .select({ count: sql<number>`count(*)` })
      .from(complaints)
      .where(and(
        eq(complaints.department, department),
        sql`${complaints.createdAt} >= ${cutoffDate}`
      ));
    return result[0]?.count || 0;
  }

  async getFaultTypeDistributionLastDays(department: string, days: number): Promise<{ category: string; count: number }[]> {
    const cutoffDate = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
    const result = await this.db
      .select({
        category: complaints.category,
        count: sql<number>`count(*)`,
      })
      .from(complaints)
      .where(and(
        eq(complaints.department, department),
        sql`${complaints.createdAt} >= ${cutoffDate}`
      ))
      .groupBy(complaints.category)
      .orderBy(sql`count(*) DESC`);
    return result;
  }

  // Assignment methods
  async createAssignment(data: NewComplaintAssignment): Promise<ComplaintAssignment> {
    const result = await this.db.insert(complaintAssignments).values(data).returning();
    return result[0];
  }

  async deactivateAssignments(complaintId: string): Promise<void> {
    await this.db
      .update(complaintAssignments)
      .set({ isActive: false })
      .where(eq(complaintAssignments.complaintId, complaintId));
  }

  async getActiveAssignments(complaintId: string): Promise<ComplaintAssignment[]> {
    return this.db
      .select()
      .from(complaintAssignments)
      .where(and(eq(complaintAssignments.complaintId, complaintId), eq(complaintAssignments.isActive, true)));
  }

  // Comment methods
  async createComment(data: NewComplaintComment): Promise<ComplaintComment> {
    const result = await this.db.insert(complaintComments).values(data).returning();
    return result[0];
  }

  async getCommentsByComplaintId(complaintId: string): Promise<ComplaintComment[]> {
    return this.db
      .select()
      .from(complaintComments)
      .where(eq(complaintComments.complaintId, complaintId))
      .orderBy(complaintComments.createdAt);
  }

  // History methods
  async createHistory(data: NewComplaintHistory): Promise<ComplaintHistory> {
    const result = await this.db.insert(complaintHistory).values(data).returning();
    return result[0];
  }

  async getHistoryByComplaintId(complaintId: string): Promise<ComplaintHistory[]> {
    return this.db
      .select()
      .from(complaintHistory)
      .where(eq(complaintHistory.complaintId, complaintId))
      .orderBy(complaintHistory.createdAt);
  }

  // Follower methods
  async addFollower(complaintId: string, userId: string): Promise<void> {
    await this.db.insert(complaintFollowers).values({ complaintId, userId, followedAt: new Date() });
  }

  async removeFollower(complaintId: string, userId: string): Promise<void> {
    await this.db
      .delete(complaintFollowers)
      .where(and(eq(complaintFollowers.complaintId, complaintId), eq(complaintFollowers.userId, userId)));
  }

  async getFollowers(complaintId: string): Promise<string[]> {
    const result = await this.db
      .select({ userId: complaintFollowers.userId })
      .from(complaintFollowers)
      .where(eq(complaintFollowers.complaintId, complaintId));
    return result.map(r => r.userId);
  }

  async isFollowing(complaintId: string, userId: string): Promise<boolean> {
    const result = await this.db
      .select()
      .from(complaintFollowers)
      .where(and(eq(complaintFollowers.complaintId, complaintId), eq(complaintFollowers.userId, userId)))
      .limit(1);
    return result.length > 0;
  }

  async getFollowerCount(complaintId: string): Promise<number> {
    const result = await this.db
      .select({ count: sql<number>`count(*)` })
      .from(complaintFollowers)
      .where(eq(complaintFollowers.complaintId, complaintId));
    return result[0]?.count || 0;
  }

  // Complex queries with joins
  async getComplaintsWithDetails(userId?: string, userRole?: string): Promise<any[]> {
    let whereCondition = sql`1=1`;

    if (userRole === 'student' && userId) {
      whereCondition = sql`(${complaints.createdByUserId} = ${userId} OR ${complaints.studentEmail} IN (
        SELECT email FROM ${users} WHERE id = ${userId}
      ))`;
    } else if (userRole === 'team_member' && userId) {
      whereCondition = sql`${complaints.assignedTeamMemberId} = ${userId}`;
    } else if (userRole === 'supervisor' && userId) {
      whereCondition = sql`${complaints.assignedSupervisorId} = ${userId}`;
    }

    const rows = await this.db
      .select({
        complaint: complaints,
        supervisorName: users.name,
        supervisorEmail: users.email,
        teamMemberEmail: sql<string>`(
          SELECT email FROM ${users} WHERE id = ${complaints.assignedTeamMemberId}
        )`,
        followerCount: sql<number>`(
          SELECT COUNT(*) FROM ${complaintFollowers} WHERE complaint_id = ${complaints.id}
        )`,
        isFollowing: userId ? sql<boolean>`(
          SELECT EXISTS(
            SELECT 1 FROM ${complaintFollowers}
            WHERE complaint_id = ${complaints.id} AND user_id = ${userId}
          )
        )` : sql<boolean>`false`,
      })
      .from(complaints)
      .leftJoin(users, eq(complaints.assignedSupervisorId, users.id))
      .where(whereCondition)
      .orderBy(desc(complaints.createdAt));

    if (rows.length === 0) return [];

    const complaintIds = rows.map((row) => row.complaint.id);

    const [commentRows, historyRows] = await Promise.all([
      this.db.select().from(complaintComments).where(inArray(complaintComments.complaintId, complaintIds)).orderBy(complaintComments.createdAt),
      this.db.select().from(complaintHistory).where(inArray(complaintHistory.complaintId, complaintIds)).orderBy(complaintHistory.createdAt),
    ]);

    const commentsByComplaint = new Map<string, any[]>();
    for (const comment of commentRows) {
      const list = commentsByComplaint.get(comment.complaintId) || [];
      list.push({
        id: comment.id,
        author: comment.author,
        timestamp: comment.createdAt,
        text: comment.text,
        type: comment.commentType === 'work_note' ? 'work_note' : 'comment',
      });
      commentsByComplaint.set(comment.complaintId, list);
    }

    const historyByComplaint = new Map<string, any[]>();
    for (const entry of historyRows) {
      const list = historyByComplaint.get(entry.complaintId) || [];
      list.push({
        id: entry.id,
        complaintId: entry.complaintId,
        action: entry.action,
        actorUserId: entry.actorUserId,
        actorName: entry.actorName,
        notes: entry.notes,
        oldValue: entry.oldValue,
        newValue: entry.newValue,
        createdAt: entry.createdAt,
      });
      historyByComplaint.set(entry.complaintId, list);
    }

    return rows.map((row) => {
      const c = row.complaint;
      return {
        id: c.id,
        title: c.title,
        studentName: c.studentName,
        studentEmail: c.studentEmail,
        hostelName: c.hostelName,
        roomNumber: c.roomNumber,
        startDate: c.createdAt,
        endDate: c.closedAt || c.resolvedAt || null,
        department: c.department,
        category: c.category,
        description: c.description,
        status: c.status,
        priority: c.priority,
        assignedTo: row.supervisorName || null,
        assignedSupervisorId: c.assignedSupervisorId,
        assignedSupervisorEmail: row.supervisorEmail || null,
        hodEmail: row.supervisorEmail || null,
        assignedTeamMemberEmail: row.teamMemberEmail || null,
        assignedTeamMemberId: c.assignedTeamMemberId,
        history: commentsByComplaint.get(c.id) || [],
        auditTrail: historyByComplaint.get(c.id) || [],
        involvedUsers: [c.createdByEmail, row.supervisorEmail, row.teamMemberEmail].filter(Boolean),
        createdBy: c.createdByEmail,
        createdByUserId: c.createdByUserId,
        dedupeKey: c.dedupeKey,
        followerCount: Number(row.followerCount || 0),
        isFollowing: Boolean(row.isFollowing),
        cannotResolveReason: c.cannotResolveReason,
        suggestedAction: c.suggestedAction,
        cannotResolveAt: c.cannotResolveAt,
        dueAt: c.dueAt,
        slaStatus: c.slaStatus,
      };
    });
  }
}

export const complaintRepository = new ComplaintRepository();

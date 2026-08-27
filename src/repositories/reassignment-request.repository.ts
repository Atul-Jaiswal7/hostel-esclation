import { eq, and, desc, inArray } from 'drizzle-orm';
import { getDb } from '@/db';
import {
  reassignmentRequests,
  type ReassignmentRequest,
  type NewReassignmentRequest
} from '@/db/schema';

export class ReassignmentRequestRepository {
  private db = getDb();

  async findById(id: string): Promise<ReassignmentRequest | null> {
    const result = await this.db
      .select()
      .from(reassignmentRequests)
      .where(eq(reassignmentRequests.id, id))
      .limit(1);
    return result[0] || null;
  }

  async create(data: NewReassignmentRequest): Promise<ReassignmentRequest> {
    const result = await this.db
      .insert(reassignmentRequests)
      .values(data)
      .returning();
    return result[0];
  }

  async update(id: string, data: Partial<NewReassignmentRequest>): Promise<ReassignmentRequest | null> {
    const result = await this.db
      .update(reassignmentRequests)
      .set(data)
      .where(eq(reassignmentRequests.id, id))
      .returning();
    return result[0] || null;
  }

  async delete(id: string): Promise<void> {
    await this.db.delete(reassignmentRequests).where(eq(reassignmentRequests.id, id));
  }

  async findByComplaintId(complaintId: string): Promise<ReassignmentRequest[]> {
    return this.db
      .select()
      .from(reassignmentRequests)
      .where(eq(reassignmentRequests.complaintId, complaintId))
      .orderBy(desc(reassignmentRequests.createdAt));
  }

  async findPendingByComplaintId(complaintId: string): Promise<ReassignmentRequest | null> {
    const result = await this.db
      .select()
      .from(reassignmentRequests)
      .where(and(
        eq(reassignmentRequests.complaintId, complaintId),
        eq(reassignmentRequests.status, 'PENDING')
      ))
      .limit(1);
    return result[0] || null;
  }

  async findPendingByDepartment(department: string): Promise<ReassignmentRequest[]> {
    return this.db
      .select()
      .from(reassignmentRequests)
      .where(and(
        eq(reassignmentRequests.currentDepartment, department),
        eq(reassignmentRequests.status, 'PENDING')
      ))
      .orderBy(desc(reassignmentRequests.createdAt));
  }

  async findByStatus(status: string): Promise<ReassignmentRequest[]> {
    return this.db
      .select()
      .from(reassignmentRequests)
      .where(eq(reassignmentRequests.status, status))
      .orderBy(desc(reassignmentRequests.createdAt));
  }

  async findByRequestedBy(userId: string): Promise<ReassignmentRequest[]> {
    return this.db
      .select()
      .from(reassignmentRequests)
      .where(eq(reassignmentRequests.requestedByUserId, userId))
      .orderBy(desc(reassignmentRequests.createdAt));
  }
}

export const reassignmentRequestRepository = new ReassignmentRequestRepository();

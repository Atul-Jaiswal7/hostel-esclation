import { complaintRepository, userRepository, reassignmentRequestRepository } from '@/repositories';
import { randomId } from '@/lib/postgres';
import type { NewComplaint, NewReassignmentRequest } from '@/db/schema';
import type { SessionUser } from '@/lib/backend';
import { emailService } from './email.service';

export interface CreateComplaintInput {
  title: string;
  studentName: string;
  studentEmail: string;
  hostelName: string;
  roomNumber: string;
  category: string;
  faultType: string;
  department: string;
  description: string;
  priority?: string;
  scope: 'room' | 'floor' | 'block' | 'hostel';
  block?: string;
  floor?: string;
  createdBy: string;
  createdByUserId?: string;
}

export interface ComplaintScope {
  hostel: string;
  block?: string;
  floor?: string;
  room?: string;
  faultType: string;
}

export class ComplaintService {
  async createComplaint(input: CreateComplaintInput): Promise<string> {
    const dedupeKey = this.buildDedupeKey({
      hostel: input.hostelName,
      block: input.block,
      floor: input.floor,
      room: input.roomNumber,
      faultType: input.category,
    });

    // Check for duplicates
    const duplicates = await complaintRepository.findByDedupeKey(dedupeKey);
    if (duplicates.length > 0) {
      const error = new Error('An active complaint already exists with these details.');
      (error as any).code = 'DUPLICATE_COMPLAINT';
      (error as any).duplicates = duplicates;
      throw error;
    }

    // Auto-assign supervisor if department has one
    const supervisor = await userRepository.findActiveSupervisorByDepartment(input.department);
    const assignedSupervisorId = supervisor?.id || null;
    const status = assignedSupervisorId ? 'ASSIGNED' : 'OPEN';

    // Calculate SLA
    const priority = input.priority || 'MEDIUM';
    const dueAt = this.calculateDueDate(priority);
    const slaStatus = this.calculateSlaStatus(dueAt);

    const complaintData: NewComplaint = {
      id: randomId('cmp_'),
      title: input.title,
      studentName: input.studentName,
      studentEmail: input.studentEmail.toLowerCase(),
      hostelName: input.hostelName,
      roomNumber: input.roomNumber,
      category: input.category,
      department: input.department,
      description: input.description,
      status,
      priority,
      dedupeKey,
      assignedSupervisorId,
      createdByUserId: input.createdByUserId || null,
      createdByEmail: input.createdBy,
      dueAt,
      slaStatus,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    const complaint = await complaintRepository.create(complaintData);

    // Create history entry
    await complaintRepository.createHistory({
      id: randomId('hist_'),
      complaintId: complaint.id,
      actorUserId: input.createdByUserId || null,
      actorName: input.studentName,
      action: 'CREATED',
      notes: input.title,
      newValue: status,
      createdAt: new Date(),
    });

    // Auto-assign supervisor if found
    if (supervisor) {
      await complaintRepository.createAssignment({
        id: randomId('asg_'),
        complaintId: complaint.id,
        supervisorUserId: supervisor.id,
        assignedByUserId: null,
        assignmentType: 'supervisor',
        notes: 'Auto-assigned by system',
        isActive: true,
        createdAt: new Date(),
      });

      await complaintRepository.createHistory({
        id: randomId('hist_'),
        complaintId: complaint.id,
        actorUserId: null,
        actorName: 'System',
        action: 'ASSIGNED',
        newValue: supervisor.id,
        notes: `Automatically assigned to ${supervisor.name} (${input.department} Supervisor)`,
        createdAt: new Date(),
      });
    }

    return complaint.id;
  }

  async assignTeamMember(
    complaintId: string,
    teamMemberId: string,
    actor: SessionUser,
    notes?: string
  ): Promise<void> {
    const complaint = await complaintRepository.findById(complaintId);
    if (!complaint) throw new Error('Complaint not found');

    const teamMember = await userRepository.findById(teamMemberId);
    if (!teamMember) throw new Error('Team member not found');

    // Deactivate previous assignments
    await complaintRepository.deactivateAssignments(complaintId);

    // Create new assignment
    await complaintRepository.createAssignment({
      id: randomId('asg_'),
      complaintId,
      teamMemberUserId: teamMemberId,
      assignedByUserId: actor.id,
      assignmentType: 'team_member',
      notes: notes || `Assigned by ${actor.name}`,
      isActive: true,
      createdAt: new Date(),
    });

    // Update complaint
    await complaintRepository.update(complaintId, {
      assignedTeamMemberId: teamMemberId,
      status: 'IN_PROGRESS',
    });

    // Create history
    await complaintRepository.createHistory({
      id: randomId('hist_'),
      complaintId,
      actorUserId: actor.id,
      actorName: actor.name,
      action: 'ASSIGNED',
      newValue: teamMemberId,
      notes: notes || `Assigned to ${teamMember.name}`,
      createdAt: new Date(),
    });

    // Send email notification to team member
    emailService.notifyTeamMemberAssignment(complaint, teamMember.email, actor.name, notes).catch(err =>
      console.error('Email notification error:', err)
    );
  }

  async updateStatus(
    complaintId: string,
    status: string,
    actor: SessionUser,
    comment?: string,
    cannotResolveReason?: string,
    suggestedAction?: string
  ): Promise<void> {
    const complaint = await complaintRepository.findById(complaintId);
    if (!complaint) throw new Error('Complaint not found');

    // Validate status transition
    this.validateStatusTransition(complaint.status, status, actor.role);

    const updates: Partial<NewComplaint> = {
      status,
      updatedAt: new Date(),
    };

    if (status === 'CANNOT_RESOLVE') {
      if (!cannotResolveReason || !suggestedAction) {
        throw new Error('Reason and suggested action are required when marking as cannot resolve.');
      }
      updates.cannotResolveReason = cannotResolveReason;
      updates.suggestedAction = suggestedAction;
      updates.cannotResolveAt = new Date();
    }

    if (status === 'ESCALATED') {
      updates.escalatedAt = new Date();
    }

    if (status === 'RESOLVED') {
      updates.resolvedAt = new Date();
    }

    if (status === 'REOPENED') {
      // When reopening, remove the resolved timestamp
      updates.resolvedAt = null;
    }

    if (status === 'CLOSED') {
      updates.closedAt = new Date();
    }

    await complaintRepository.update(complaintId, updates);

    // Send email notifications
    if (status === 'RESOLVED') {
      emailService.notifyComplaintResolved(complaint).catch(err =>
        console.error('Email notification error:', err)
      );
    } else if (status === 'REOPENED') {
      emailService.notifyComplaintReopened(complaint, comment).catch(err =>
        console.error('Email notification error:', err)
      );
    }

    // Create history
    const actionMap: Record<string, string> = {
      'CANNOT_RESOLVE': 'CANNOT_RESOLVE',
      'ESCALATED': 'ESCALATED',
      'REOPENED': 'REOPENED',
    };
    const action = actionMap[status] || 'STATUS_CHANGED';

    await complaintRepository.createHistory({
      id: randomId('hist_'),
      complaintId,
      actorUserId: actor.id,
      actorName: actor.name,
      action,
      notes: comment || `Status changed to ${status}`,
      oldValue: complaint.status,
      newValue: status,
      createdAt: new Date(),
    });

    // Add comment if provided
    if (comment) {
      await complaintRepository.createComment({
        id: randomId('cmt_'),
        complaintId,
        userId: actor.id,
        author: actor.email,
        text: comment,
        commentType: 'comment',
        createdAt: new Date(),
      });
    }
  }

  private validateStatusTransition(currentStatus: string, newStatus: string, userRole: string): void {
    // Valid transition rules
    const validTransitions: Record<string, string[]> = {
      'OPEN': ['ASSIGNED', 'CANNOT_RESOLVE', 'ESCALATED'],
      'ASSIGNED': ['IN_PROGRESS', 'CANNOT_RESOLVE', 'ESCALATED'],
      'IN_PROGRESS': ['RESOLVED', 'CANNOT_RESOLVE', 'ESCALATED'],
      'CANNOT_RESOLVE': ['IN_PROGRESS', 'ESCALATED'],
      'ESCALATED': ['IN_PROGRESS', 'RESOLVED', 'CANNOT_RESOLVE'],
      'RESOLVED': ['REOPENED', 'CLOSED'],
      'REOPENED': ['ASSIGNED', 'IN_PROGRESS', 'CANNOT_RESOLVE', 'ESCALATED'],
      'CLOSED': [], // Cannot transition from closed
    };

    // Students can only reopen RESOLVED complaints
    if (userRole === 'student' && newStatus !== 'REOPENED') {
      throw new Error('Students can only reopen resolved complaints');
    }

    // Students can only reopen, not perform other transitions
    if (userRole === 'student' && currentStatus !== 'RESOLVED') {
      throw new Error('Invalid transition for student role');
    }

    const allowedTransitions = validTransitions[currentStatus] || [];
    if (!allowedTransitions.includes(newStatus)) {
      throw new Error(`Cannot transition from ${currentStatus} to ${newStatus}`);
    }
  }

  async updatePriority(complaintId: string, priority: string, actor: SessionUser): Promise<void> {
    const complaint = await complaintRepository.findById(complaintId);
    if (!complaint) throw new Error('Complaint not found');

    const previousPriority = complaint.priority;
    await complaintRepository.update(complaintId, {
      priority,
      dueAt: this.calculateDueDate(priority),
      slaStatus: this.calculateSlaStatus(this.calculateDueDate(priority)),
      updatedAt: new Date(),
    });

    await complaintRepository.createHistory({
      id: randomId('hist_'),
      complaintId,
      actorUserId: actor.id,
      actorName: actor.name,
      action: 'PRIORITY_CHANGED',
      oldValue: previousPriority,
      newValue: priority,
      notes: `Priority changed from ${previousPriority} to ${priority}`,
      createdAt: new Date(),
    });
  }

  async addComment(complaintId: string, text: string, actor: SessionUser): Promise<void> {
    await complaintRepository.createComment({
      id: randomId('cmt_'),
      complaintId,
      userId: actor.id,
      author: actor.email,
      text,
      commentType: 'comment',
      createdAt: new Date(),
    });

    await complaintRepository.createHistory({
      id: randomId('hist_'),
      complaintId,
      actorUserId: actor.id,
      actorName: actor.name,
      action: 'COMMENT_ADDED',
      notes: text,
      createdAt: new Date(),
    });
  }

  async followComplaint(complaintId: string, userId: string, userName: string): Promise<void> {
    await complaintRepository.addFollower(complaintId, userId);

    await complaintRepository.createHistory({
      id: randomId('hist_'),
      complaintId,
      actorUserId: userId,
      actorName: userName,
      action: 'FOLLOWED',
      notes: `${userName} followed this complaint`,
      createdAt: new Date(),
    });
  }

  async unfollowComplaint(complaintId: string, userId: string): Promise<void> {
    await complaintRepository.removeFollower(complaintId, userId);
  }

  async requestReassignment(
    complaintId: string,
    actor: SessionUser,
    reason: string,
    requestedDepartment?: string
  ): Promise<void> {
    const complaint = await complaintRepository.findById(complaintId);
    if (!complaint) throw new Error('Complaint not found');

    // Only team members can request reassignment
    if (actor.role !== 'team_member') {
      throw new Error('Only team members can request reassignment');
    }

    // Check if there's already a pending reassignment request
    const existing = await reassignmentRequestRepository.findPendingByComplaintId(complaintId);
    if (existing) {
      throw new Error('There is already a pending reassignment request for this complaint');
    }

    // Create reassignment request
    const request: NewReassignmentRequest = {
      id: randomId('reass_'),
      complaintId,
      requestedByUserId: actor.id,
      currentDepartment: complaint.department,
      requestedDepartment: requestedDepartment || null,
      reason,
      status: 'PENDING',
      createdAt: new Date(),
    };

    await reassignmentRequestRepository.create(request);

    // Create history entry
    await complaintRepository.createHistory({
      id: randomId('hist_'),
      complaintId,
      actorUserId: actor.id,
      actorName: actor.name,
      action: 'REASSIGNED',
      notes: `Reassignment request submitted: ${reason}`,
      newValue: `Requested: ${requestedDepartment || 'To be determined'}`,
      createdAt: new Date(),
    });

    // Send email notification to supervisor
    const supervisor = await userRepository.findActiveSupervisorByDepartment(complaint.department);
    if (supervisor) {
      emailService.notifyReassignmentRequest(
        complaintId,
        complaint.title,
        actor.name,
        supervisor.email,
        reason
      ).catch(err =>
        console.error('Email notification error:', err)
      );
    }
  }

  async approveReassignmentRequest(
    requestId: string,
    actor: SessionUser,
    reviewNotes?: string
  ): Promise<void> {
    const request = await reassignmentRequestRepository.findById(requestId);
    if (!request) throw new Error('Reassignment request not found');

    if (request.status !== 'PENDING') {
      throw new Error(`Cannot approve a ${request.status.toLowerCase()} request`);
    }

    // If no specific department was requested, use the current department
    const newDepartment = request.requestedDepartment || request.currentDepartment;

    // Update the complaint with new department if specified
    if (request.requestedDepartment) {
      await complaintRepository.update(request.complaintId, {
        department: request.requestedDepartment,
      });
    }

    // Update the reassignment request
    await reassignmentRequestRepository.update(requestId, {
      status: 'APPROVED',
      reviewedByUserId: actor.id,
      reviewNotes,
      reviewedAt: new Date(),
    });

    // Create history entry
    await complaintRepository.createHistory({
      id: randomId('hist_'),
      complaintId: request.complaintId,
      actorUserId: actor.id,
      actorName: actor.name,
      action: 'REASSIGNED',
      notes: `Reassignment request approved. ${reviewNotes ? `Notes: ${reviewNotes}` : ''}`,
      oldValue: request.currentDepartment,
      newValue: newDepartment,
      createdAt: new Date(),
    });
  }

  async rejectReassignmentRequest(
    requestId: string,
    actor: SessionUser,
    reviewNotes: string
  ): Promise<void> {
    const request = await reassignmentRequestRepository.findById(requestId);
    if (!request) throw new Error('Reassignment request not found');

    if (request.status !== 'PENDING') {
      throw new Error(`Cannot reject a ${request.status.toLowerCase()} request`);
    }

    // Update the reassignment request
    await reassignmentRequestRepository.update(requestId, {
      status: 'REJECTED',
      reviewedByUserId: actor.id,
      reviewNotes,
      reviewedAt: new Date(),
    });

    // Create history entry
    await complaintRepository.createHistory({
      id: randomId('hist_'),
      complaintId: request.complaintId,
      actorUserId: actor.id,
      actorName: actor.name,
      action: 'REASSIGNED',
      notes: `Reassignment request rejected. Reason: ${reviewNotes}`,
      createdAt: new Date(),
    });
  }

  async getComplaintDetails(complaintId: string): Promise<any> {
    const complaint = await complaintRepository.findById(complaintId);
    if (!complaint) return null;

    const comments = await complaintRepository.getCommentsByComplaintId(complaintId);
    const history = await complaintRepository.getHistoryByComplaintId(complaintId);
    const followers = await complaintRepository.getFollowers(complaintId);

    return {
      ...complaint,
      comments,
      history,
      followers,
    };
  }

  private buildDedupeKey(scope: ComplaintScope): string {
    const parts = [scope.hostel];
    if (scope.block) parts.push(scope.block);
    if (scope.floor) parts.push(scope.floor);
    if (scope.room) parts.push(scope.room);
    parts.push(scope.faultType);
    return parts.join('|');
  }

  private calculateDueDate(priority: string): Date {
    const hours = {
      LOW: 72,
      MEDIUM: 48,
      HIGH: 24,
      CRITICAL: 4,
    }[priority] || 48;

    return new Date(Date.now() + hours * 60 * 60 * 1000);
  }

  private calculateSlaStatus(dueDate: Date): string {
    const now = new Date();
    const hoursUntilDue = (dueDate.getTime() - now.getTime()) / (1000 * 60 * 60);

    if (hoursUntilDue < 0) return 'breached';
    if (hoursUntilDue < 12) return 'at-risk';
    return 'on-track';
  }
}

export const complaintService = new ComplaintService();

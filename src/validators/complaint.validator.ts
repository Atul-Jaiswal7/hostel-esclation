import { z } from 'zod';

export const complaintScopeEnum = z.enum(['room', 'floor', 'block', 'hostel']);

export const createComplaintSchema = z.object({
  title: z.string().min(5, 'Title must be at least 5 characters').max(200, 'Title must be less than 200 characters'),
  studentName: z.string().min(2, 'Student name must be at least 2 characters').max(100, 'Student name must be less than 100 characters'),
  studentEmail: z.string().email('Invalid email address'),
  hostelName: z.string().min(1, 'Hostel name is required'),
  block: z.string().optional(),
  floor: z.string().optional(),
  roomNumber: z.string().min(1, 'Room number is required'),
  category: z.string().min(1, 'Category is required'),
  faultType: z.string().min(1, 'Fault type is required'),
  department: z.string().optional(),
  description: z.string().min(10, 'Description must be at least 10 characters').max(2000, 'Description must be less than 2000 characters'),
  priority: z.enum(['LOW', 'MEDIUM', 'HIGH', 'CRITICAL']).default('MEDIUM'),
  scope: complaintScopeEnum,
  images: z.array(z.string().url()).optional(),
});

export const updateComplaintStatusSchema = z.object({
  complaintId: z.string().min(1, 'Complaint ID is required'),
  status: z.enum(['OPEN', 'ASSIGNED', 'IN_PROGRESS', 'CANNOT_RESOLVE', 'ESCALATED', 'RESOLVED', 'REOPENED', 'CLOSED']),
  comment: z.string().optional(),
  cannotResolveReason: z.string().optional(),
  suggestedAction: z.string().optional(),
}).refine((data) => {
  if (data.status === 'CANNOT_RESOLVE') {
    return data.cannotResolveReason && data.suggestedAction;
  }
  return true;
}, {
  message: 'Reason and suggested action are required when marking as cannot resolve',
  path: ['cannotResolveReason'],
});

export const updateComplaintPrioritySchema = z.object({
  complaintId: z.string().min(1, 'Complaint ID is required'),
  priority: z.enum(['LOW', 'MEDIUM', 'HIGH', 'CRITICAL']),
});

export const assignTeamMemberSchema = z.object({
  complaintId: z.string().min(1, 'Complaint ID is required'),
  teamMemberId: z.string().min(1, 'Team member ID is required'),
  notes: z.string().optional(),
});

export const addCommentSchema = z.object({
  complaintId: z.string().min(1, 'Complaint ID is required'),
  text: z.string().min(1, 'Comment must be at least 1 character').max(1000, 'Comment must be less than 1000 characters'),
});

export const followComplaintSchema = z.object({
  complaintId: z.string().min(1, 'Complaint ID is required'),
});

export const getComplaintsSchema = z.object({
  status: z.enum(['OPEN', 'ASSIGNED', 'IN_PROGRESS', 'CANNOT_RESOLVE', 'ESCALATED', 'RESOLVED', 'REOPENED', 'CLOSED']).optional(),
  priority: z.enum(['LOW', 'MEDIUM', 'HIGH', 'CRITICAL']).optional(),
  department: z.string().optional(),
  hostelName: z.string().optional(),
  limit: z.number().int().min(1).max(100).default(50),
  offset: z.number().int().min(0).default(0),
});

export const requestReassignmentSchema = z.object({
  reason: z.string().min(10, 'Reason must be at least 10 characters').max(500, 'Reason must be less than 500 characters'),
  requestedDepartment: z.string().optional(),
});

export const approveReassignmentRequestSchema = z.object({
  reviewNotes: z.string().optional(),
});

export const rejectReassignmentRequestSchema = z.object({
  reviewNotes: z.string().min(5, 'Review notes must be at least 5 characters').max(500, 'Review notes must be less than 500 characters'),
});

export type CreateComplaintInput = z.infer<typeof createComplaintSchema>;
export type UpdateComplaintStatusInput = z.infer<typeof updateComplaintStatusSchema>;
export type UpdateComplaintPriorityInput = z.infer<typeof updateComplaintPrioritySchema>;
export type AssignTeamMemberInput = z.infer<typeof assignTeamMemberSchema>;
export type AddCommentInput = z.infer<typeof addCommentSchema>;
export type FollowComplaintInput = z.infer<typeof followComplaintSchema>;
export type GetComplaintsInput = z.infer<typeof getComplaintsSchema>;
export type RequestReassignmentInput = z.infer<typeof requestReassignmentSchema>;
export type ApproveReassignmentRequestInput = z.infer<typeof approveReassignmentRequestSchema>;
export type RejectReassignmentRequestInput = z.infer<typeof rejectReassignmentRequestSchema>;

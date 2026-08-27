import { pgTable, text, timestamp, boolean, integer, serial, index, uniqueIndex } from 'drizzle-orm/pg-core';
import { relations } from 'drizzle-orm';

export const users = pgTable('users', {
  id: text('id').primaryKey(),
  email: text('email').notNull().unique(),
  name: text('name').notNull(),
  passwordHash: text('password_hash').notNull(),
  role: text('role').notNull().default('student'),
  department: text('department').notNull().default('General'),
  hostel: text('hostel'),
  isAdmin: boolean('is_admin').notNull().default(false),
  isActive: boolean('is_active').notNull().default(true),
  emailVerifiedAt: timestamp('email_verified_at', { mode: 'date', withTimezone: true }),
  verificationTokenHash: text('verification_token_hash'),
  verificationTokenExpiresAt: timestamp('verification_token_expires_at', { mode: 'date', withTimezone: true }),
  resetTokenHash: text('reset_token_hash'),
  resetTokenExpiresAt: timestamp('reset_token_expires_at', { mode: 'date', withTimezone: true }),
  createdAt: timestamp('created_at', { mode: 'date', withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { mode: 'date', withTimezone: true }).notNull().defaultNow(),
}, (table) => ({
  emailIdx: index('idx_users_email').on(table.email),
}));

export const sessions = pgTable('sessions', {
  id: text('id').primaryKey(),
  userId: text('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  tokenHash: text('token_hash').notNull().unique(),
  expiresAt: timestamp('expires_at', { mode: 'date', withTimezone: true }).notNull(),
  createdAt: timestamp('created_at', { mode: 'date', withTimezone: true }).notNull().defaultNow(),
}, (table) => ({
  userIdIdx: index('idx_sessions_user_id').on(table.userId),
  tokenHashIdx: index('idx_sessions_token_hash').on(table.tokenHash),
}));

export const settingsItems = pgTable('settings_items', {
  id: serial('id').primaryKey(),
  category: text('category').notNull(),
  value: text('value').notNull(),
}, (table) => ({
  categoryValueUnique: uniqueIndex('settings_items_category_value_unique').on(table.category, table.value),
}));

export const complaints = pgTable('complaints', {
  id: text('id').primaryKey(),
  title: text('title').notNull(),
  studentName: text('student_name').notNull(),
  studentEmail: text('student_email').notNull(),
  hostelName: text('hostel_name').notNull(),
  roomNumber: text('room_number').notNull(),
  category: text('category').notNull(),
  department: text('department').notNull(),
  description: text('description').notNull(),
  status: text('status').notNull().default('OPEN'),
  priority: text('priority').notNull().default('MEDIUM'),
  dedupeKey: text('dedupe_key'),
  assignedSupervisorId: text('assigned_supervisor_id').references(() => users.id, { onDelete: 'set null' }),
  assignedTeamMemberId: text('assigned_team_member_id').references(() => users.id, { onDelete: 'set null' }),
  createdByUserId: text('created_by_user_id').references(() => users.id, { onDelete: 'set null' }),
  createdByEmail: text('created_by_email').notNull(),
  cannotResolveReason: text('cannot_resolve_reason'),
  suggestedAction: text('suggested_action'),
  cannotResolveAt: timestamp('cannot_resolve_at', { mode: 'date', withTimezone: true }),
  escalatedAt: timestamp('escalated_at', { mode: 'date', withTimezone: true }),
  resolvedAt: timestamp('resolved_at', { mode: 'date', withTimezone: true }),
  closedAt: timestamp('closed_at', { mode: 'date', withTimezone: true }),
  dueAt: timestamp('due_at', { mode: 'date', withTimezone: true }),
  slaStatus: text('sla_status'),
  createdAt: timestamp('created_at', { mode: 'date', withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { mode: 'date', withTimezone: true }).notNull().defaultNow(),
}, (table) => ({
  statusIdx: index('idx_complaints_status').on(table.status),
  priorityIdx: index('idx_complaints_priority').on(table.priority),
  hostelCategoryIdx: index('idx_complaints_hostel_category').on(table.hostelName, table.category),
  createdByIdx: index('idx_complaints_created_by').on(table.createdByUserId),
  supervisorIdx: index('idx_complaints_supervisor').on(table.assignedSupervisorId),
  teamMemberIdx: index('idx_complaints_team_member').on(table.assignedTeamMemberId),
  teamMemberDueIdx: index('idx_complaints_team_member_due').on(table.assignedTeamMemberId, table.dueAt),
  priorityStatusIdx: index('idx_complaints_priority_status').on(table.priority, table.status),
  // Note: Partial unique index for dedupe_key on active complaints will be handled in custom migration
  // Drizzle doesn't support partial indexes directly in schema definition
}));

export const complaintAssignments = pgTable('complaint_assignments', {
  id: text('id').primaryKey(),
  complaintId: text('complaint_id').notNull().references(() => complaints.id, { onDelete: 'cascade' }),
  supervisorUserId: text('supervisor_user_id').references(() => users.id, { onDelete: 'set null' }),
  teamMemberUserId: text('team_member_user_id').references(() => users.id, { onDelete: 'set null' }),
  assignedByUserId: text('assigned_by_user_id').references(() => users.id, { onDelete: 'set null' }),
  assignmentType: text('assignment_type').notNull(),
  isActive: boolean('is_active').notNull().default(true),
  notes: text('notes'),
  createdAt: timestamp('created_at', { mode: 'date', withTimezone: true }).notNull().defaultNow(),
}, (table) => ({
  complaintIdx: index('idx_complaint_assignments_complaint').on(table.complaintId, table.isActive),
}));

export const complaintFollowers = pgTable('complaint_followers', {
  complaintId: text('complaint_id').notNull().references(() => complaints.id, { onDelete: 'cascade' }),
  userId: text('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  followedAt: timestamp('followed_at', { mode: 'date', withTimezone: true }).notNull().defaultNow(),
}, (table) => ({
  pk: uniqueIndex('complaint_followers_pk').on(table.complaintId, table.userId),
}));

export const complaintComments = pgTable('complaint_comments', {
  id: text('id').primaryKey(),
  complaintId: text('complaint_id').notNull().references(() => complaints.id, { onDelete: 'cascade' }),
  userId: text('user_id').references(() => users.id, { onDelete: 'set null' }),
  author: text('author').notNull(),
  text: text('text').notNull(),
  commentType: text('comment_type').notNull().default('comment'),
  createdAt: timestamp('created_at', { mode: 'date', withTimezone: true }).notNull().defaultNow(),
}, (table) => ({
  complaintIdx: index('idx_complaint_comments_complaint').on(table.complaintId, table.createdAt),
}));

export const complaintHistory = pgTable('complaint_history', {
  id: text('id').primaryKey(),
  complaintId: text('complaint_id').notNull().references(() => complaints.id, { onDelete: 'cascade' }),
  actorUserId: text('actor_user_id').references(() => users.id, { onDelete: 'set null' }),
  actorName: text('actor_name').notNull(),
  action: text('action').notNull(),
  notes: text('notes'),
  oldValue: text('old_value'),
  newValue: text('new_value'),
  createdAt: timestamp('created_at', { mode: 'date', withTimezone: true }).notNull().defaultNow(),
}, (table) => ({
  complaintIdx: index('idx_complaint_history_complaint').on(table.complaintId, table.createdAt),
}));

export const notifications = pgTable('notifications', {
  id: text('id').primaryKey(),
  userId: text('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  complaintId: text('complaint_id').references(() => complaints.id, { onDelete: 'cascade' }),
  type: text('type').notNull(),
  title: text('title').notNull(),
  message: text('message').notNull(),
  readAt: timestamp('read_at', { mode: 'date', withTimezone: true }),
  createdAt: timestamp('created_at', { mode: 'date', withTimezone: true }).notNull().defaultNow(),
}, (table) => ({
  userIdx: index('idx_notifications_user').on(table.userId, table.readAt, table.createdAt),
}));

export const reassignmentRequests = pgTable('reassignment_requests', {
  id: text('id').primaryKey(),
  complaintId: text('complaint_id').notNull().references(() => complaints.id, { onDelete: 'cascade' }),
  requestedByUserId: text('requested_by_user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  currentDepartment: text('current_department').notNull(),
  requestedDepartment: text('requested_department'),
  reason: text('reason').notNull(),
  status: text('status').notNull().default('PENDING'), // PENDING, APPROVED, REJECTED
  reviewedByUserId: text('reviewed_by_user_id').references(() => users.id, { onDelete: 'set null' }),
  reviewNotes: text('review_notes'),
  createdAt: timestamp('created_at', { mode: 'date', withTimezone: true }).notNull().defaultNow(),
  reviewedAt: timestamp('reviewed_at', { mode: 'date', withTimezone: true }),
}, (table) => ({
  complaintIdx: index('idx_reassignment_requests_complaint').on(table.complaintId),
  statusIdx: index('idx_reassignment_requests_status').on(table.status),
  requestedByIdx: index('idx_reassignment_requests_requested_by').on(table.requestedByUserId),
}));

// Relations
export const usersRelations = relations(users, ({ many }) => ({
  sessions: many(sessions),
  assignedComplaintsAsSupervisor: many(complaints, { relationName: 'supervisorComplaints' }),
  assignedComplaintsAsTeamMember: many(complaints, { relationName: 'teamMemberComplaints' }),
  createdComplaints: many(complaints, { relationName: 'createdComplaints' }),
  complaintAssignmentsAsSupervisor: many(complaintAssignments, { relationName: 'supervisorAssignments' }),
  complaintAssignmentsAsTeamMember: many(complaintAssignments, { relationName: 'teamMemberAssignments' }),
  complaintAssignmentsAsAssigner: many(complaintAssignments, { relationName: 'assignerAssignments' }),
  complaintComments: many(complaintComments),
  complaintHistory: many(complaintHistory),
  notifications: many(notifications),
  followingComplaints: many(complaintFollowers),
}));

export const sessionsRelations = relations(sessions, ({ one }) => ({
  user: one(users, {
    fields: [sessions.userId],
    references: [users.id],
  }),
}));

export const complaintsRelations = relations(complaints, ({ one, many }) => ({
  assignedSupervisor: one(users, {
    fields: [complaints.assignedSupervisorId],
    references: [users.id],
    relationName: 'supervisorComplaints',
  }),
  assignedTeamMember: one(users, {
    fields: [complaints.assignedTeamMemberId],
    references: [users.id],
    relationName: 'teamMemberComplaints',
  }),
  createdBy: one(users, {
    fields: [complaints.createdByUserId],
    references: [users.id],
    relationName: 'createdComplaints',
  }),
  assignments: many(complaintAssignments),
  followers: many(complaintFollowers),
  comments: many(complaintComments),
  history: many(complaintHistory),
  notifications: many(notifications),
}));

export const complaintAssignmentsRelations = relations(complaintAssignments, ({ one }) => ({
  complaint: one(complaints, {
    fields: [complaintAssignments.complaintId],
    references: [complaints.id],
  }),
  supervisor: one(users, {
    fields: [complaintAssignments.supervisorUserId],
    references: [users.id],
    relationName: 'supervisorAssignments',
  }),
  teamMember: one(users, {
    fields: [complaintAssignments.teamMemberUserId],
    references: [users.id],
    relationName: 'teamMemberAssignments',
  }),
  assignedBy: one(users, {
    fields: [complaintAssignments.assignedByUserId],
    references: [users.id],
    relationName: 'assignerAssignments',
  }),
}));

export const complaintFollowersRelations = relations(complaintFollowers, ({ one }) => ({
  complaint: one(complaints, {
    fields: [complaintFollowers.complaintId],
    references: [complaints.id],
  }),
  user: one(users, {
    fields: [complaintFollowers.userId],
    references: [users.id],
  }),
}));

export const complaintCommentsRelations = relations(complaintComments, ({ one }) => ({
  complaint: one(complaints, {
    fields: [complaintComments.complaintId],
    references: [complaints.id],
  }),
  user: one(users, {
    fields: [complaintComments.userId],
    references: [users.id],
  }),
}));

export const complaintHistoryRelations = relations(complaintHistory, ({ one }) => ({
  complaint: one(complaints, {
    fields: [complaintHistory.complaintId],
    references: [complaints.id],
  }),
  actor: one(users, {
    fields: [complaintHistory.actorUserId],
    references: [users.id],
  }),
}));

export const notificationsRelations = relations(notifications, ({ one }) => ({
  user: one(users, {
    fields: [notifications.userId],
    references: [users.id],
  }),
  complaint: one(complaints, {
    fields: [notifications.complaintId],
    references: [complaints.id],
  }),
}));

export const reassignmentRequestsRelations = relations(reassignmentRequests, ({ one }) => ({
  complaint: one(complaints, {
    fields: [reassignmentRequests.complaintId],
    references: [complaints.id],
  }),
  requestedBy: one(users, {
    fields: [reassignmentRequests.requestedByUserId],
    references: [users.id],
    relationName: 'reassignmentRequestsAsRequester',
  }),
  reviewedBy: one(users, {
    fields: [reassignmentRequests.reviewedByUserId],
    references: [users.id],
    relationName: 'reassignmentRequestsAsReviewer',
  }),
}));

export type User = typeof users.$inferSelect;
export type NewUser = typeof users.$inferInsert;
export type Session = typeof sessions.$inferSelect;
export type NewSession = typeof sessions.$inferInsert;
export type Complaint = typeof complaints.$inferSelect;
export type NewComplaint = typeof complaints.$inferInsert;
export type ComplaintAssignment = typeof complaintAssignments.$inferSelect;
export type NewComplaintAssignment = typeof complaintAssignments.$inferInsert;
export type ComplaintComment = typeof complaintComments.$inferSelect;
export type NewComplaintComment = typeof complaintComments.$inferInsert;
export type ComplaintHistory = typeof complaintHistory.$inferSelect;
export type NewComplaintHistory = typeof complaintHistory.$inferInsert;
export type Notification = typeof notifications.$inferSelect;
export type NewNotification = typeof notifications.$inferInsert;
export type ReassignmentRequest = typeof reassignmentRequests.$inferSelect;
export type NewReassignmentRequest = typeof reassignmentRequests.$inferInsert;

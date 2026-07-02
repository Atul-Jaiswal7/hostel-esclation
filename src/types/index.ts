export const USER_ROLES = [
  "student",
  "team_member",
  "supervisor",
  "hostel_office",
  "admin",
] as const;

export type UserRole = (typeof USER_ROLES)[number];
export type EmployeeRole = UserRole;
export type Department = string;
export type ComplaintPriority = "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";
export type SlaStatus = "on-track" | "at-risk" | "breached";
export type ComplaintStatus =
  | "OPEN"
  | "ASSIGNED"
  | "IN_PROGRESS"
  | "CANNOT_RESOLVE"
  | "ESCALATED"
  | "RESOLVED"
  | "CLOSED";

export type EscalationStatus = ComplaintStatus;

export interface Comment {
  id: string;
  author: string;
  timestamp: Date;
  text: string;
  type?: "comment" | "work_note";
}

export interface ComplaintHistoryEntry {
  id: string;
  complaintId: string;
  action:
    | "CREATED"
    | "ASSIGNED"
    | "REASSIGNED"
    | "FOLLOWED"
    | "STATUS_CHANGED"
    | "PRIORITY_CHANGED"
    | "ESCALATED"
    | "CANNOT_RESOLVE"
    | "RESOLVED"
    | "CLOSED"
    | "COMMENT_ADDED";
  actorUserId: string | null;
  actorName: string;
  notes: string | null;
  oldValue?: string | null;
  newValue?: string | null;
  createdAt: Date;
}

export interface ComplaintFollower {
  complaintId: string;
  userId: string;
  followedAt: Date;
}

export interface NotificationRecord {
  id: string;
  userId: string;
  complaintId: string | null;
  type: string;
  title: string;
  message: string;
  readAt: Date | null;
  createdAt: Date;
}

export interface Escalation {
  id: string;
  title: string;
  studentName: string;
  studentEmail: string;
  hostelName: string;
  roomNumber: string;
  startDate: Date;
  endDate: Date | null;
  department: Department;
  category: string;
  description: string;
  status: ComplaintStatus;
  priority: ComplaintPriority;
  assignedTo: string | null;
  assignedSupervisorId?: string | null;
  assignedSupervisorEmail?: string | null;
  hodEmail: string | null;
  assignedTeamMemberEmail: string | null;
  assignedTeamMemberId?: string | null;
  assignedExternalVendor: string | null;
  history: Comment[];
  auditTrail?: ComplaintHistoryEntry[];
  involvedUsers: string[];
  createdBy: string;
  createdByUserId?: string | null;
  dedupeKey?: string | null;
  followerCount: number;
  isFollowing?: boolean;
  suggestedPriority?: ComplaintPriority | null;
  cannotResolveReason?: string | null;
  suggestedAction?: string | null;
  cannotResolveAt?: Date | null;
  dueAt?: Date | null;
  slaStatus?: SlaStatus | null;
  scheduledOrder?: number | null;
  estimatedArrivalAt?: Date | null;
}

export interface Employee {
  id: string;
  name: string;
  email: string;
  role: EmployeeRole;
  department: Department;
  hostel?: string | null;
  isAdmin?: boolean;
  createdAt?: Date;
  isActive?: boolean;
}

export interface DashboardMetric {
  label: string;
  value: number;
}

export interface DashboardData {
  myComplaints: Escalation[];
  followedComplaints: Escalation[];
  assignedComplaints: Escalation[];
  escalatedComplaints: Escalation[];
  pendingComplaints: Escalation[];
  priorityDistribution: DashboardMetric[];
  systemAnalytics: DashboardMetric[];
  complaintTrends: DashboardMetric[];
}

export interface HostelDistance {
  id: string;
  hostelA: string;
  hostelB: string;
  distanceKm: number;
  avgTravelMinutes?: number | null;
}

export interface SlaSettings {
  LOW: number;
  MEDIUM: number;
  HIGH: number;
  CRITICAL: number;
}

export interface SchedulingWeights {
  priority: number;
  travel: number;
  urgency: number;
}

export interface Settings {
  slaHours: SlaSettings;
  schedulingWeights: SchedulingWeights;
}

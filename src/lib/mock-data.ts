import { Escalation, Employee, ComplaintStatus, Department, EmployeeRole } from "@/types";

export const INITIAL_DEPARTMENTS: Department[] = [
  "Maintenance",
  "Mess",
  "Water",
  "Electricity",
  "Security",
  "Cleaning",
  "Internet",
  "Other",
];

export const INITIAL_STATUSES: ComplaintStatus[] = [
  "OPEN",
  "ASSIGNED",
  "IN_PROGRESS",
  "CANNOT_RESOLVE",
  "ESCALATED",
  "RESOLVED",
  "CLOSED",
];

export const INITIAL_ROLES: EmployeeRole[] = [
  "student",
  "team_member",
  "supervisor",
  "hostel_office",
  "admin",
];

export const MOCK_ESCALATIONS: Omit<
  Escalation,
  "id" | "startDate" | "endDate" | "history" | "auditTrail"
>[] = [
  {
    title: "Leaking washroom tap in A-101",
    studentName: "Rahul Sharma",
    studentEmail: "rahul.sharma@manit.ac.in",
    hostelName: "Hostel A",
    roomNumber: "101",
    department: "Water",
    category: "Water",
    description:
      "The washroom tap is leaking continuously and water is collecting on the floor.",
    status: "OPEN",
    priority: "MEDIUM",
    assignedTo: "Dr. Meera Sharma",
    assignedSupervisorId: null,
    assignedSupervisorEmail: "supervisor.water@manit.ac.in",
    hodEmail: "supervisor.water@manit.ac.in",
    assignedTeamMemberEmail: "team.water1@manit.ac.in",
    assignedTeamMemberId: null,
    assignedExternalVendor: null,
    involvedUsers: ["admin@manit.ac.in", "supervisor.water@manit.ac.in"],
    createdBy: "rahul.sharma@manit.ac.in",
    createdByUserId: null,
    dedupeKey: null,
    followerCount: 8,
    isFollowing: false,
    suggestedPriority: "MEDIUM",
    cannotResolveReason: null,
    suggestedAction: null,
    cannotResolveAt: null,
  },
];

export const MOCK_EMPLOYEES: Omit<Employee, "id">[] = [
  {
    name: "Admin User",
    email: "admin@manit.ac.in",
    role: "admin",
    department: "Management",
    isAdmin: true,
  },
  {
    name: "Hostel Office User",
    email: "hostel.office@manit.ac.in",
    role: "hostel_office",
    department: "Hostel Office",
    isAdmin: false,
  },
  {
    name: "Dr. Rajesh Kumar",
    email: "supervisor.maintenance@manit.ac.in",
    role: "supervisor",
    department: "Maintenance",
    isAdmin: false,
  },
  {
    name: "Dr. Meera Sharma",
    email: "supervisor.water@manit.ac.in",
    role: "supervisor",
    department: "Water",
    isAdmin: false,
  },
  {
    name: "Water Team 1",
    email: "team.water1@manit.ac.in",
    role: "team_member",
    department: "Water",
    isAdmin: false,
  },
];

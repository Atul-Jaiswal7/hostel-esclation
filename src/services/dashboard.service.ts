import { complaintRepository, userRepository } from '@/repositories';
import type { SessionUser } from '@/lib/backend';

export interface DashboardMetrics {
  activeComplaints: number;
  complaintsLast30Days: number;
  resolvedToday: number;
  pendingMoreThan7Days: number;
  departmentWiseActive: Array<{ department: string; count: number }>;
  recentComplaints: any[];
}

export interface SupervisorDashboardMetrics {
  activeComplaints: number;
  complaintsLast30Days: number;
  resolvedToday: number;
  overdueComplaints: number;
  teamMemberWorkload: Array<{ userId: string; name: string; email: string; activeCount: number }>;
  faultTypeDistribution: Array<{ category: string; count: number }>;
}

export interface TeamMemberDashboardMetrics {
  assignedComplaints: number;
  pending: number;
  inProgress: number;
  resolvedToday: number;
}

export class DashboardService {
  async getHostelOfficeDashboard(): Promise<DashboardMetrics> {
    const activeComplaints = await complaintRepository.getActiveComplaintsCount();
    const complaintsLast30Days = await complaintRepository.getComplaintsCountInLastDays(30);
    const resolvedToday = await complaintRepository.getResolvedTodayCount();
    const pendingMoreThan7Days = await complaintRepository.findPendingMoreThanDays(7);
    const departmentWiseActive = await complaintRepository.getDepartmentWiseActiveCounts();
    const recentComplaints = await complaintRepository.listAll(10, 0);

    return {
      activeComplaints,
      complaintsLast30Days,
      resolvedToday,
      pendingMoreThan7Days: pendingMoreThan7Days.length,
      departmentWiseActive,
      recentComplaints,
    };
  }

  async getSupervisorDashboard(supervisorId: string, department: string): Promise<SupervisorDashboardMetrics> {
    const assignedComplaints = await complaintRepository.findByAssignedSupervisorId(supervisorId);
    const activeComplaints = assignedComplaints.filter(c =>
      ['OPEN', 'ASSIGNED', 'IN_PROGRESS'].includes(c.status)
    ).length;

    const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    const complaintsLast30Days = assignedComplaints.filter(c =>
      c.createdAt >= thirtyDaysAgo
    ).length;

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const resolvedToday = assignedComplaints.filter(c =>
      c.status === 'RESOLVED' && c.resolvedAt && c.resolvedAt >= today
    ).length;

    const overdueComplaints = assignedComplaints.filter(c =>
      c.dueAt && c.dueAt < new Date() && ['OPEN', 'ASSIGNED', 'IN_PROGRESS'].includes(c.status)
    ).length;

    // Get team members for this department
    const teamMembers = await userRepository.findTeamMembersByDepartment(department);
    const teamMemberWorkload = await Promise.all(
      teamMembers.map(async (member) => {
        const memberComplaints = await complaintRepository.findByAssignedTeamMemberId(member.id);
        const activeCount = memberComplaints.filter(c =>
          ['IN_PROGRESS', 'ASSIGNED'].includes(c.status)
        ).length;
        return {
          userId: member.id,
          name: member.name,
          email: member.email,
          activeCount,
        };
      })
    );

    // Get fault-type distribution for last 30 days
    const faultTypeDistribution = await complaintRepository.getFaultTypeDistributionLastDays(department, 30);

    return {
      activeComplaints,
      complaintsLast30Days,
      resolvedToday,
      overdueComplaints,
      teamMemberWorkload,
      faultTypeDistribution,
    };
  }

  async getTeamMemberDashboard(teamMemberId: string): Promise<TeamMemberDashboardMetrics> {
    const assignedComplaints = await complaintRepository.findByAssignedTeamMemberId(teamMemberId);
    const pending = assignedComplaints.filter(c => c.status === 'ASSIGNED').length;
    const inProgress = assignedComplaints.filter(c => c.status === 'IN_PROGRESS').length;

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const resolvedToday = assignedComplaints.filter(c => 
      c.status === 'RESOLVED' && c.resolvedAt && c.resolvedAt >= today
    ).length;

    return {
      assignedComplaints: assignedComplaints.length,
      pending,
      inProgress,
      resolvedToday,
    };
  }

  async getStudentDashboard(studentEmail: string, userId?: string): Promise<any> {
    const myComplaints = await complaintRepository.findByStudentEmail(studentEmail);
    const activeComplaints = myComplaints.filter(c => 
      ['OPEN', 'ASSIGNED', 'IN_PROGRESS'].includes(c.status)
    ).length;
    const resolvedComplaints = myComplaints.filter(c => c.status === 'RESOLVED').length;
    const closedComplaints = myComplaints.filter(c => c.status === 'CLOSED').length;

    return {
      myComplaints,
      activeComplaints,
      resolvedComplaints,
      closedComplaints,
    };
  }

  async getAdminDashboard(): Promise<DashboardMetrics & { totalUsers: number; activeUsers: number }> {
    const hostelOfficeMetrics = await this.getHostelOfficeDashboard();
    const allUsers = await userRepository.listAll();
    const activeUsers = allUsers.filter(u => u.isActive).length;

    return {
      ...hostelOfficeMetrics,
      totalUsers: allUsers.length,
      activeUsers,
    };
  }
}

export const dashboardService = new DashboardService();

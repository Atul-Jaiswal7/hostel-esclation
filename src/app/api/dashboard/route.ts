import { NextRequest, NextResponse } from "next/server";
import { dashboardService } from "@/services";
import { requireUser } from "@/lib/rbac";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  try {
    const user = await requireUser(request);
    
    let dashboard;
    switch (user.role) {
      case 'hostel_office':
      case 'admin':
        dashboard = await dashboardService.getHostelOfficeDashboard();
        break;
      case 'supervisor':
        dashboard = await dashboardService.getSupervisorDashboard(user.id, user.department);
        break;
      case 'team_member':
        dashboard = await dashboardService.getTeamMemberDashboard(user.id);
        break;
      case 'student':
        dashboard = await dashboardService.getStudentDashboard(user.email, user.id);
        break;
      default:
        throw new Error('Invalid role');
    }

    return NextResponse.json({ dashboard });
  } catch (error) {
    const status = (error as Error & { status?: number }).status || 500;
    return NextResponse.json({ error: error instanceof Error ? error.message : "Failed to load dashboard" }, { status });
  }
}

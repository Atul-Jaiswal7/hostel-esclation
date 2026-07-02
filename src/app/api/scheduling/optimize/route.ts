import { NextRequest, NextResponse } from "next/server";
import { requireRole, requireUser } from "@/lib/rbac";
import { query, withTransaction } from "@/lib/postgres";
import { getSchedulingWeights, calculateSlaStatus } from "@/lib/backend";
import type { ComplaintPriority, Escalation } from "@/types";

export const runtime = "nodejs";

interface OptimizedStop {
  complaintId: string;
  hostelName: string;
  priority: ComplaintPriority;
  dueAt: Date | null;
  estimatedArrivalAt: Date;
  travelMinutes: number;
  order: number;
}

interface SchedulingInput {
  teamMemberId: string;
  startHostel?: string | null;
}

// Priority weights for scoring
const PRIORITY_WEIGHTS: Record<ComplaintPriority, number> = {
  CRITICAL: 100,
  HIGH: 75,
  MEDIUM: 50,
  LOW: 25,
};

export async function POST(request: NextRequest) {
  try {
    const user = await requireUser(request);
    await requireRole(request, ["team_member", "supervisor", "admin"]);

    const body: SchedulingInput = await request.json();
    const { teamMemberId, startHostel } = body;

    if (!teamMemberId) {
      return NextResponse.json(
        { error: "teamMemberId is required" },
        { status: 400 }
      );
    }

    // Verify user has permission (either is the team member, their supervisor, or admin)
    if (user.role !== "admin" && user.id !== teamMemberId) {
      // Check if user is supervisor of this team member
      const supervisorCheck = await query<any>(
        `SELECT id FROM users WHERE id = $1 AND role = 'supervisor'`,
        [user.id]
      );
      if (supervisorCheck.rows.length === 0) {
        return NextResponse.json(
          { error: "You don't have permission to optimize this route" },
          { status: 403 }
        );
      }
    }

    // Fetch open complaints assigned to this team member
    const complaintsResult = await query<any>(
      `SELECT id, hostel_name AS "hostelName", priority, due_at AS "dueAt", created_at AS "createdAt"
       FROM complaints
       WHERE assigned_team_member_id = $1
         AND status IN ('OPEN', 'ASSIGNED', 'IN_PROGRESS')
       ORDER BY due_at ASC NULLS LAST`,
      [teamMemberId]
    );

    const complaints = complaintsResult.rows.map((row: any) => ({
      ...row,
      dueAt: row.dueAt ? new Date(row.dueAt) : null,
      createdAt: new Date(row.createdAt),
    }));

    if (complaints.length === 0) {
      return NextResponse.json({ stops: [], message: "No open complaints to optimize" });
    }

    // Fetch hostel distances
    const distancesResult = await query<any>(
      `SELECT hostel_a AS "hostelA", hostel_b AS "hostelB", distance_km AS "distanceKm", avg_travel_minutes AS "avgTravelMinutes"
       FROM hostel_distances`
    );

    const distanceMap = new Map<string, number>();
    for (const row of distancesResult.rows) {
      const key = `${row.hostelA}_${row.hostelB}`;
      const reverseKey = `${row.hostelB}_${row.hostelA}`;
      const travelMinutes = row.avgTravelMinutes || Math.round(row.distanceKm * 12); // Default: 12 min per km
      distanceMap.set(key, travelMinutes);
      distanceMap.set(reverseKey, travelMinutes);
    }

    // Get scheduling weights
    const weights = await getSchedulingWeights();

    // Get all unique hostels
    const hostels = Array.from(new Set(complaints.map((c) => c.hostelName)));
    const currentHostel = startHostel || hostels[0];

    // Weighted Nearest Neighbor algorithm
    const optimizedStops: OptimizedStop[] = [];
    const remainingComplaints = [...complaints];
    let currentTime = new Date();
    let currentLocation = currentHostel;

    let order = 0;
    while (remainingComplaints.length > 0) {
      let bestScore = -Infinity;
      let bestComplaint: any = null;
      let bestTravelMinutes = 0;

      for (const complaint of remainingComplaints) {
        // Calculate travel time
        const distanceKey = `${currentLocation}_${complaint.hostelName}`;
        const travelMinutes = distanceMap.get(distanceKey) || 15; // Default 15 min if unknown

        // Calculate hours until due
        let hoursUntilDue = Infinity;
        if (complaint.dueAt) {
          hoursUntilDue = (complaint.dueAt.getTime() - currentTime.getTime()) / (1000 * 60 * 60);
        }

        // Calculate urgency score (higher when closer to due date)
        const urgencyScore = hoursUntilDue < Infinity ? Math.max(0, 100 - hoursUntilDue) : 0;

        // Calculate priority score
        const priorityScore = PRIORITY_WEIGHTS[complaint.priority as ComplaintPriority] || 50;

        // Calculate final score using weighted formula
        // score = (w1 * priority) - (w2 * travel) - (w3 * hoursUntilDue)
        const score = 
          (weights.priority * priorityScore) - 
          (weights.travel * travelMinutes) - 
          (weights.urgency * Math.min(hoursUntilDue, 100));

        if (score > bestScore) {
          bestScore = score;
          bestComplaint = complaint;
          bestTravelMinutes = travelMinutes;
        }
      }

      if (bestComplaint) {
        // Calculate estimated arrival time
        const arrivalTime = new Date(currentTime.getTime() + bestTravelMinutes * 60 * 1000);

        optimizedStops.push({
          complaintId: bestComplaint.id,
          hostelName: bestComplaint.hostelName,
          priority: bestComplaint.priority,
          dueAt: bestComplaint.dueAt,
          estimatedArrivalAt: arrivalTime,
          travelMinutes: bestTravelMinutes,
          order: order++,
        });

        // Update current state
        currentTime = arrivalTime;
        currentLocation = bestComplaint.hostelName;

        // Remove from remaining
        const index = remainingComplaints.indexOf(bestComplaint);
        remainingComplaints.splice(index, 1);
      } else {
        break;
      }
    }

    // Update database with optimized schedule
    await withTransaction(async (client) => {
      // Clear previous schedule for this team member
      await client.query(
        `UPDATE complaints 
         SET scheduled_order = NULL, estimated_arrival_at = NULL 
         WHERE assigned_team_member_id = $1`,
        [teamMemberId]
      );

      // Set new schedule
      for (const stop of optimizedStops) {
        await client.query(
          `UPDATE complaints 
           SET scheduled_order = $2, estimated_arrival_at = $3 
           WHERE id = $1`,
          [stop.complaintId, stop.order, stop.estimatedArrivalAt]
        );
      }
    });

    // Calculate statistics
    const totalTravelTime = optimizedStops.reduce((sum, stop) => sum + stop.travelMinutes, 0);
    const breaches = optimizedStops.filter(
      (stop) => stop.dueAt && stop.estimatedArrivalAt > stop.dueAt
    ).length;

    return NextResponse.json({
      stops: optimizedStops,
      statistics: {
        totalStops: optimizedStops.length,
        totalTravelMinutes: totalTravelTime,
        estimatedCompletionTime: optimizedStops.length > 0 
          ? optimizedStops[optimizedStops.length - 1].estimatedArrivalAt 
          : null,
        potentialBreaches: breaches,
      },
    });
  } catch (error) {
    console.error("Error in scheduling optimization:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to optimize schedule" },
      { status: 500 }
    );
  }
}

export async function GET(request: NextRequest) {
  try {
    const user = await requireUser(request);
    await requireRole(request, ["team_member", "supervisor", "admin"]);

    const { searchParams } = new URL(request.url);
    const teamMemberId = searchParams.get("teamMemberId") || user.id;

    // Verify permission
    if (user.role !== "admin" && user.id !== teamMemberId) {
      const supervisorCheck = await query<any>(
        `SELECT id FROM users WHERE id = $1 AND role = 'supervisor'`,
        [user.id]
      );
      if (supervisorCheck.rows.length === 0) {
        return NextResponse.json(
          { error: "You don't have permission to view this route" },
          { status: 403 }
        );
      }
    }

    // Fetch current schedule
    const result = await query<any>(
      `SELECT id, hostel_name AS "hostelName", priority, due_at AS "dueAt", 
              estimated_arrival_at AS "estimatedArrivalAt", scheduled_order AS "order"
       FROM complaints
       WHERE assigned_team_member_id = $1
         AND scheduled_order IS NOT NULL
         AND status IN ('OPEN', 'ASSIGNED', 'IN_PROGRESS')
       ORDER BY scheduled_order ASC`,
      [teamMemberId]
    );

    const stops = result.rows.map((row: any) => ({
      complaintId: row.id,
      hostelName: row.hostelName,
      priority: row.priority,
      dueAt: row.dueAt ? new Date(row.dueAt) : null,
      estimatedArrivalAt: row.estimatedArrivalAt ? new Date(row.estimatedArrivalAt) : null,
      order: row.order,
    }));

    return NextResponse.json({ stops });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to fetch schedule" },
      { status: 500 }
    );
  }
}

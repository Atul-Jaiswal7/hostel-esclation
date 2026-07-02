import { NextRequest, NextResponse } from "next/server";
import { requireRole, requireUser } from "@/lib/rbac";
import { query, randomId, withTransaction } from "@/lib/postgres";
import type { HostelDistance } from "@/types";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  try {
    const user = await requireUser(request);
    
    // Only admins can view hostel distances
    await requireRole(request, ["admin"]);

    const result = await query<any>(
      `SELECT id, hostel_a AS "hostelA", hostel_b AS "hostelB", 
              distance_km AS "distanceKm", avg_travel_minutes AS "avgTravelMinutes"
       FROM hostel_distances
       ORDER BY hostel_a, hostel_b`
    );

    return NextResponse.json({ distances: result.rows });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to fetch hostel distances" },
      { status: 401 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const user = await requireRole(request, ["admin"]);

    const body = await request.json();
    const { hostelA, hostelB, distanceKm, avgTravelMinutes } = body;

    if (!hostelA || !hostelB || distanceKm === undefined) {
      return NextResponse.json(
        { error: "hostelA, hostelB, and distanceKm are required" },
        { status: 400 }
      );
    }

    // Sort hostels alphabetically to ensure consistent IDs
    const [sortedA, sortedB] = [hostelA, hostelB].sort();
    const id = `${sortedA}_${sortedB}`;

    await withTransaction(async (client) => {
      await client.query(
        `INSERT INTO hostel_distances (id, hostel_a, hostel_b, distance_km, avg_travel_minutes)
         VALUES ($1, $2, $3, $4, $5)
         ON CONFLICT (hostel_a, hostel_b) 
         DO UPDATE SET distance_km = $4, avg_travel_minutes = $5, updated_at = NOW()`,
        [id, sortedA, sortedB, distanceKm, avgTravelMinutes || null]
      );
    });

    return NextResponse.json({ success: true, id });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to save hostel distance" },
      { status: 500 }
    );
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const user = await requireRole(request, ["admin"]);

    const { searchParams } = new URL(request.url);
    const hostelA = searchParams.get("hostelA");
    const hostelB = searchParams.get("hostelB");

    if (!hostelA || !hostelB) {
      return NextResponse.json(
        { error: "hostelA and hostelB query parameters are required" },
        { status: 400 }
      );
    }

    // Sort hostels alphabetically
    const [sortedA, sortedB] = [hostelA, hostelB].sort();

    await query(
      `DELETE FROM hostel_distances WHERE hostel_a = $1 AND hostel_b = $2`,
      [sortedA, sortedB]
    );

    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to delete hostel distance" },
      { status: 500 }
    );
  }
}

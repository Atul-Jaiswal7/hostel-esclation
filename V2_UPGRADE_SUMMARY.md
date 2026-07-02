# Hostel Escalation System v2.0 Upgrade Summary

## Overview
This document summarizes the v2.0 upgrade to the Hostel Escalation System, adding priority-based scheduling, SLA tracking, and distance-based route optimization.

## New Features Implemented

### 1. Priority-Based Complaint Management
- **Priority Levels**: LOW, MEDIUM, HIGH, CRITICAL
- **AI-Powered Priority Suggestion**: Gemini AI now suggests both department and priority based on complaint description
- **Hostel Office Priority Setting**: Priority is set by Hostel Office (not students) to prevent gaming
- **SLA Tracking**: Each priority maps to a target resolution time (configurable in Settings)
  - CRITICAL: 4 hours (default)
  - HIGH: 24 hours (default)
  - MEDIUM: 72 hours (default)
  - LOW: 168 hours (default)

### 2. SLA Status Tracking
- **SLA Status**: on-track, at-risk, breached
- **Due Date Calculation**: Automatically computed when priority is set
- **Real-time Status Updates**: SLA status updates based on current time vs due date
- **Dashboard Metrics**: Admin dashboard shows SLA breaches and at-risk complaints

### 3. Hostel Distance Matrix
- **New Collection**: `hostel_distances` stores pairwise distances between hostels
- **Admin UI**: Matrix/grid interface for entering distances in km
- **Symmetric Storage**: A→B automatically fills B→A
- **Travel Time Calculation**: Default 12 min/km (configurable)

### 4. Route Optimization (Scheduling)
- **Algorithm**: Weighted Nearest Neighbor heuristic
  - Score = (priority × priority_weight) - (travel_minutes × travel_weight) - (hours_until_due × urgency_weight)
- **Optimization API**: `/api/scheduling/optimize` generates optimal visiting order
- **"My Route" UI**: Team Members/Supervisors can view their optimized route with ETAs
- **Re-optimize Button**: On-demand route recalculation when assignments change
- **Configurable Weights**: Admin can tune priority vs efficiency tradeoff in Settings

### 5. Enhanced Dashboard
- **SLA Breaches Card**: Shows count of breached SLAs (Admin only)
- **SLA At Risk Card**: Shows count of at-risk complaints (Admin only)
- **Travel Time Saved**: Estimated minutes saved through route optimization
- **Color-coded Priority Badges**: Visual priority indicators in tables

### 6. Enhanced Escalation Table
- **Priority Column**: Color-coded badges (CRITICAL=red, HIGH=orange, MEDIUM=yellow, LOW=green)
- **SLA Status Column**: Shows on-track/at-risk/breached status
- **Due Date Column**: Displays calculated due date
- **Filtering**: Both priority and SLA status are filterable

### 7. Priority Assignment Dialog
- **AI Suggestion Button**: Hostel Office can get AI-suggested priority
- **Override Capability**: Manual priority selection always available
- **Priority Updates**: Can change priority when updating status

## Database Schema Changes

### New Fields in `complaints` Table
- `due_at` (TIMESTAMPTZ): Calculated due date based on priority
- `sla_status` (TEXT): Current SLA status (on-track/at-risk/breached)
- `scheduled_order` (INTEGER): Position in optimized route
- `estimated_arrival_at` (TIMESTAMPTZ): ETA for scheduled stops

### New Table: `hostel_distances`
- `id` (TEXT PRIMARY KEY): `${hostelA}_${hostelB}` (sorted)
- `hostel_a` (TEXT): First hostel
- `hostel_b` (TEXT): Second hostel
- `distance_km` (NUMERIC): Distance in kilometers
- `avg_travel_minutes` (INTEGER): Optional travel time override
- UNIQUE constraint on (hostel_a, hostel_b)

### New Indexes
- `idx_complaints_team_member_due`: (assigned_team_member_id, due_at)
- `idx_complaints_priority_status`: (priority, status)
- `idx_hostel_distances_hostels`: (hostel_a, hostel_b)

## New API Endpoints

### Hostel Distances
- `GET /api/hostel-distances`: Fetch all hostel distances
- `POST /api/hostel-distances`: Save/update distance between hostels
- `DELETE /api/hostel-distances?hostelA=X&hostelB=Y`: Remove distance

### Scheduling
- `POST /api/scheduling/optimize`: Generate optimized route for team member
- `GET /api/scheduling/optimize?teamMemberId=X`: Fetch current schedule

### Settings
- `GET /api/settings/sla`: Fetch SLA hour settings
- `POST /api/settings/sla`: Update SLA hour settings
- `GET /api/settings/scheduling-weights`: Fetch scheduling weights
- `POST /api/settings/scheduling-weights`: Update scheduling weights

### AI (Enhanced)
- `POST /api/ai/suggest-department`: Now returns both `department` and `priority`

## New Components

### Admin Settings
- `DistanceMatrix`: Matrix UI for configuring hostel distances
- `SlaSettings`: SLA hours and scheduling weights configuration

### Dashboard
- `MyRoute`: Team Member/Supervisor route optimization view

## Migration Instructions

### 1. Run Database Migration
Execute the migration script to update existing escalations:
```bash
# Connect to your Neon database and run:
psql $DATABASE_URL -f db/migration-v2.sql
```

### 2. Configure Hostel Distances
1. Log in as Admin
2. Navigate to Settings → Distance Matrix
3. Enter actual distances between all hostel pairs
4. Click Save

### 3. Configure SLA Settings (Optional)
1. Navigate to Settings → SLA Settings
2. Adjust SLA hours for each priority if defaults don't match requirements
3. Click Save

### 4. Configure Scheduling Weights (Optional)
1. Navigate to Settings → Scheduling Weights
2. Tune weights based on operational priorities:
   - Higher priority weight = prioritize urgent complaints
   - Higher travel weight = minimize travel distance
   - Higher urgency weight = prioritize near-due complaints
3. Click Save

### 5. Test Route Optimization
1. Log in as Team Member or Supervisor
2. Navigate to "My Route" (new tab/section)
3. Click "Re-optimize Route" to generate schedule
4. Review optimized stops with ETAs

## Usage Workflow

### For Hostel Office
1. Review new complaint
2. Click AI wand icon to get suggested priority (optional)
3. Select/override priority
4. Due date and SLA status auto-calculate
5. Assign to Supervisor (existing workflow)

### For Team Members
1. View assigned complaints
2. Navigate to "My Route"
3. Click "Re-optimize Route" to generate optimal visiting order
4. Follow the optimized route with ETAs
5. Mark stops as arrived/resolved

### For Admins
1. Configure hostel distances in Settings
2. Monitor SLA breaches on Dashboard
3. Adjust SLA hours and scheduling weights as needed
4. Review travel time saved metrics

## Algorithm Notes

### Weighted Nearest Neighbor
The current implementation uses a greedy heuristic suitable for <20 stops per person. For larger routes:
- Consider implementing OR-Tools or similar TSP solver
- Can be deployed as a serverless function for better performance
- The current approach prioritizes speed and simplicity

### Future Enhancements (Suggested)
1. **SLA Breach Auto-Escalation**: Auto-notify Supervisor's manager when SLA breached
2. **Recurring Issue Detection**: Flag same room/hostel with ≥3 complaints in 30 days
3. **Student Feedback/Rating**: 1-5 star rating after resolution
4. **Workload-Aware Assignment**: Factor current ticket count into auto-assignment
5. **Map Visualization**: Render optimized route on actual map if coordinates available
6. **Distance Auto-Fill**: Auto-compute straight-line distances from lat/long

## Files Modified/Created

### Database
- `db/neon-schema.sql`: Updated schema with new fields
- `src/lib/postgres.ts`: Schema migration logic
- `db/migration-v2.sql`: Migration script for existing data

### Backend
- `src/lib/backend.ts`: SLA functions, scheduling logic, updated queries
- `src/types/index.ts`: New types (SlaStatus, HostelDistance, SlaSettings, etc.)

### API Routes
- `src/app/api/hostel-distances/route.ts`: Distance management
- `src/app/api/scheduling/optimize/route.ts`: Route optimization
- `src/app/api/settings/sla/route.ts`: SLA settings
- `src/app/api/settings/scheduling-weights/route.ts`: Scheduling weights
- `src/app/api/ai/suggest-department/route.ts`: Enhanced with priority suggestion

### Components
- `src/components/settings/distance-matrix.tsx`: Distance matrix UI
- `src/components/settings/sla-settings.tsx`: SLA settings UI
- `src/components/dashboard/my-route.tsx`: Route optimization view
- `src/components/dashboard/columns.tsx`: Updated with priority/SLA columns
- `src/components/dashboard/update-status-dialog.tsx`: Added priority selector

### Pages
- `src/app/(main)/dashboard/page.tsx`: Enhanced with SLA metrics

## Testing Checklist

- [ ] Database migration runs successfully
- [ ] Hostel distances can be saved and retrieved
- [ ] AI returns both department and priority
- [ ] Priority selector appears in status update dialog
- [ ] Due dates calculate correctly based on priority
- [ ] SLA status updates in real-time
- [ ] Route optimization generates valid schedules
- [ ] Dashboard shows SLA breach metrics
- [ ] Table columns filter by priority and SLA status
- [ ] Settings pages save/load correctly

## Rollback Plan

If issues arise:
1. Revert code changes via git
2. Remove new columns from `complaints` table:
   ```sql
   ALTER TABLE complaints DROP COLUMN IF EXISTS due_at;
   ALTER TABLE complaints DROP COLUMN IF EXISTS sla_status;
   ALTER TABLE complaints DROP COLUMN IF EXISTS scheduled_order;
   ALTER TABLE complaints DROP COLUMN IF EXISTS estimated_arrival_at;
   ```
3. Drop `hostel_distances` table:
   ```sql
   DROP TABLE IF EXISTS hostel_distances;
   ```
4. Remove new settings from `settings_items`:
   ```sql
   DELETE FROM settings_items WHERE category IN ('sla_hours', 'scheduling_weights');
   ```

## Support
For issues or questions about the v2.0 upgrade, refer to the main README.md or check the inline code documentation.

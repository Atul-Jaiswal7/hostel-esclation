-- Migration Script for Hostel Escalation System v2.0
-- This script migrates existing escalations to include new v2.0 fields
-- Run this after deploying the schema changes

-- Step 1: Update existing complaints with due dates based on priority
-- This calculates due_at from created_at using the default SLA hours
UPDATE complaints
SET due_at = CASE 
  WHEN priority = 'CRITICAL' THEN created_at + INTERVAL '4 hours'
  WHEN priority = 'HIGH' THEN created_at + INTERVAL '24 hours'
  WHEN priority = 'MEDIUM' THEN created_at + INTERVAL '72 hours'
  WHEN priority = 'LOW' THEN created_at + INTERVAL '168 hours'
  ELSE created_at + INTERVAL '72 hours' -- Default to MEDIUM
END
WHERE due_at IS NULL;

-- Step 2: Calculate SLA status for all complaints
-- Status is based on current time vs due date
UPDATE complaints
SET sla_status = CASE 
  WHEN due_at < NOW() THEN 'breached'
  WHEN due_at < NOW() + INTERVAL '24 hours' THEN 'at-risk'
  ELSE 'on-track'
END
WHERE sla_status IS NULL AND due_at IS NOT NULL;

-- Step 3: Initialize default SLA settings in settings_items if not present
INSERT INTO settings_items (category, value)
VALUES 
  ('sla_hours', '{"priority":"CRITICAL","hours":4}'),
  ('sla_hours', '{"priority":"HIGH","hours":24}'),
  ('sla_hours', '{"priority":"MEDIUM","hours":72}'),
  ('sla_hours', '{"priority":"LOW","hours":168}')
ON CONFLICT DO NOTHING;

-- Step 4: Initialize default scheduling weights if not present
INSERT INTO settings_items (category, value)
VALUES 
  ('scheduling_weights', '{"weight":"priority","value":10}'),
  ('scheduling_weights', '{"weight":"travel","value":1}'),
  ('scheduling_weights', '{"weight":"urgency","value":5}')
ON CONFLICT DO NOTHING;

-- Step 5: Create sample hostel distances (optional - admins should configure actual distances)
-- These are placeholder distances that should be updated by Admin
INSERT INTO hostel_distances (id, hostel_a, hostel_b, distance_km, avg_travel_minutes)
VALUES 
  ('Hostel A_Hostel B', 'Hostel A', 'Hostel B', 0.5, 6),
  ('Hostel A_Hostel C', 'Hostel A', 'Hostel C', 1.0, 12),
  ('Hostel A_Hostel D', 'Hostel A', 'Hostel D', 1.5, 18),
  ('Hostel B_Hostel C', 'Hostel B', 'Hostel C', 0.8, 10),
  ('Hostel B_Hostel D', 'Hostel B', 'Hostel D', 1.2, 14),
  ('Hostel C_Hostel D', 'Hostel C', 'Hostel D', 0.6, 7)
ON CONFLICT (hostel_a, hostel_b) DO NOTHING;

-- Verification queries (run these to verify migration success)

-- Check due_at population
-- SELECT COUNT(*) as total_complaints, 
--        COUNT(due_at) as complaints_with_due_date
-- FROM complaints;

-- Check sla_status distribution
-- SELECT sla_status, COUNT(*) as count
-- FROM complaints
-- GROUP BY sla_status;

-- Check SLA settings
-- SELECT * FROM settings_items WHERE category = 'sla_hours';

-- Check scheduling weights
-- SELECT * FROM settings_items WHERE category = 'scheduling_weights';

-- Check hostel distances
-- SELECT * FROM hostel_distances;

-- Notes for Admin:
-- 1. After running this migration, review the hostel_distances table and update with actual distances
-- 2. Adjust SLA hours in Settings if the defaults don't match your requirements
-- 3. Tune scheduling weights in Settings based on your operational priorities
-- 4. The migration uses default SLA hours: CRITICAL=4h, HIGH=24h, MEDIUM=72h, LOW=168h

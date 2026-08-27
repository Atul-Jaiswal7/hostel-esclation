-- Migration: Simplify Schema
-- Description: Remove unused travel-routing/scheduling features (hostel_distances table,
--               scheduled_order/estimated_arrival_at/assigned_external_vendor columns) that
--               were never wired into the application UI. Keeps the schema focused on the
--               core complaint lifecycle so it stays easy to explain.
-- Created: 2026-08-27

-- Drop the routing/scheduling columns from complaints
ALTER TABLE complaints DROP COLUMN IF EXISTS scheduled_order;
ALTER TABLE complaints DROP COLUMN IF EXISTS estimated_arrival_at;
ALTER TABLE complaints DROP COLUMN IF EXISTS assigned_external_vendor;

-- Drop the hostel_distances table (route-optimization feature, unused)
DROP TABLE IF EXISTS hostel_distances;

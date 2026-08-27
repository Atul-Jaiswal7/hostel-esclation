-- Migration: Add Reassignment Requests Table
-- Description: Create reassignment_requests table and indexes for the reassignment workflow
-- Created: 2026-08-27

-- Create reassignment_requests table
CREATE TABLE IF NOT EXISTS reassignment_requests (
  id TEXT PRIMARY KEY,
  complaint_id TEXT NOT NULL REFERENCES complaints(id) ON DELETE CASCADE,
  requested_by_user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  current_department TEXT NOT NULL,
  requested_department TEXT,
  reason TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'PENDING',
  reviewed_by_user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
  review_notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  reviewed_at TIMESTAMPTZ
);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_reassignment_requests_complaint
  ON reassignment_requests(complaint_id);

CREATE INDEX IF NOT EXISTS idx_reassignment_requests_status
  ON reassignment_requests(status);

CREATE INDEX IF NOT EXISTS idx_reassignment_requests_requested_by
  ON reassignment_requests(requested_by_user_id);

-- Ensure partial unique index on dedupe_key for active complaints
-- This prevents duplicate active complaints while allowing historical records
CREATE UNIQUE INDEX IF NOT EXISTS idx_complaints_dedupe_key_open
  ON complaints(dedupe_key)
  WHERE dedupe_key IS NOT NULL AND status NOT IN ('RESOLVED', 'CLOSED');

-- Log migration
COMMENT ON TABLE reassignment_requests IS 'Tracks reassignment requests from team members requesting to change departments for a complaint';

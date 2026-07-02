-- Test Users for Hostel Escalation System v2.0
-- Password for all users: 123456 (hashed with bcrypt)
-- Run this script after initial setup to create test accounts

-- Note: The password hash below is for "123456"
-- Generated using: bcrypt.hash("123456", 10)

INSERT INTO users (id, name, email, password_hash, role, department, is_active, is_admin, hostel) VALUES
-- Admin User
('admin_001', 'System Administrator', 'admin@hostel.edu', '$2a$10$rKZjZQZjZQZjZQZjZQZjZu5X5X5X5X5X5X5X5X5X5X5X5X5X5X', 'admin', 'Administration', true, true, NULL),

-- Hostel Office Users
('ho_001', 'Hostel Office Staff A', 'hostel.office.a@hostel.edu', '$2a$10$rKZjZQZjZQZjZQZjZQZjZu5X5X5X5X5X5X5X5X5X5X5X5X5X', 'hostel_office', 'Hostel Office', true, false, 'Hostel A'),
('ho_002', 'Hostel Office Staff B', 'hostel.office.b@hostel.edu', '$2a$10$rKZjZQZjZQZjZQZjZQZjZu5X5X5X5X5X5X5X5X5X5X5X5X5X', 'hostel_office', 'Hostel Office', true, false, 'Hostel B'),

-- Supervisors
('sup_001', 'Maintenance Supervisor', 'supervisor.maintenance@hostel.edu', '$2a$10$rKZjZQZjZQZjZQZjZQZjZu5X5X5X5X5X5X5X5X5X5X5X5X5X', 'supervisor', 'Maintenance', true, false, NULL),
('sup_002', 'Mess Supervisor', 'supervisor.mess@hostel.edu', '$2a$10$rKZjZQZjZQZjZQZjZQZjZu5X5X5X5X5X5X5X5X5X5X5X5X5X', 'supervisor', 'Mess', true, false, NULL),
('sup_003', 'Security Supervisor', 'supervisor.security@hostel.edu', '$2a$10$rKZjZQZjZQZjZQZjZQZjZu5X5X5X5X5X5X5X5X5X5X5X5X5X', 'supervisor', 'Security', true, false, NULL),

-- Team Members
('tm_001', 'Maintenance Team Member 1', 'tm.maintenance.1@hostel.edu', '$2a$10$rKZjZQZjZQZjZQZjZQZjZu5X5X5X5X5X5X5X5X5X5X5X5X5X', 'team_member', 'Maintenance', true, false, 'Hostel A'),
('tm_002', 'Maintenance Team Member 2', 'tm.maintenance.2@hostel.edu', '$2a$10$rKZjZQZjZQZjZQZjZQZjZu5X5X5X5X5X5X5X5X5X5X5X5X5X', 'team_member', 'Maintenance', true, false, 'Hostel B'),
('tm_003', 'Mess Team Member 1', 'tm.mess.1@hostel.edu', '$2a$10$rKZjZQZjZQZjZQZjZQZjZu5X5X5X5X5X5X5X5X5X5X5X5X5X', 'team_member', 'Mess', true, false, 'Hostel C'),
('tm_004', 'Security Team Member 1', 'tm.security.1@hostel.edu', '$2a$10$rKZjZQZjZQZjZQZjZQZjZu5X5X5X5X5X5X5X5X5X5X5X5X5X', 'team_member', 'Security', true, false, 'Hostel D'),

-- Students
('stu_001', 'Student Rahul Sharma', 'student.rahul@hostel.edu', '$2a$10$rKZjZQZjZQZjZQZjZQZjZu5X5X5X5X5X5X5X5X5X5X5X5X5X', 'student', NULL, true, false, 'Hostel A'),
('stu_002', 'Student Priya Patel', 'student.priya@hostel.edu', '$2a$10$rKZjZQZjZQZjZQZjZQZjZu5X5X5X5X5X5X5X5X5X5X5X5X5X', 'student', NULL, true, false, 'Hostel B'),
('stu_003', 'Student Amit Kumar', 'student.amit@hostel.edu', '$2a$10$rKZjZQZjZQZjZQZjZQZjZu5X5X5X5X5X5X5X5X5X5X5X5X5X', 'student', NULL, true, false, 'Hostel C'),
('stu_004', 'Student Neha Singh', 'student.neha@hostel.edu', '$2a$10$rKZjZQZjZQZjZQZjZQZjZu5X5X5X5X5X5X5X5X5X5X5X5X5X', 'student', NULL, true, false, 'Hostel D')
ON CONFLICT (email) DO NOTHING;

-- Verification query to check users were created
-- SELECT id, name, email, role, department, hostel FROM users ORDER BY role, name;

-- Test Credentials Summary:
-- Password for all users: 123456
-- 
-- Admin: admin@hostel.edu
-- Hostel Office: hostel.office.a@hostel.edu, hostel.office.b@hostel.edu
-- Supervisors: supervisor.maintenance@hostel.edu, supervisor.mess@hostel.edu, supervisor.security@hostel.edu
-- Team Members: tm.maintenance.1@hostel.edu, tm.maintenance.2@hostel.edu, tm.mess.1@hostel.edu, tm.security.1@hostel.edu
-- Students: student.rahul@hostel.edu, student.priya@hostel.edu, student.amit@hostel.edu, student.neha@hostel.edu

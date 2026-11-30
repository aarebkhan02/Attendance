-- ========================================================
-- College Student Attendance Management System
-- Clean Production Initial Seed (Zero Demo Data)
-- ========================================================

USE `college_attendance`;

SET FOREIGN_KEY_CHECKS = 0;

-- 1. Users: Initial Root Administrator
-- Default Password: Admin@123 (Change in Settings upon first login)
TRUNCATE TABLE `users`;
INSERT INTO `users` (`id`, `email`, `password_hash`, `role`, `is_active`) VALUES
(1, 'admin@college.edu', '$2b$10$kMs68bYptdhjfCpOeOHM6e6KeRj2mhFpk8eRJW0WL/Njtopv/08iq', 'admin', 1);

-- 2. Clear all relational tables to ensure a completely clean slate
TRUNCATE TABLE `students`;
TRUNCATE TABLE `faculty`;
TRUNCATE TABLE `departments`;
TRUNCATE TABLE `courses`;
TRUNCATE TABLE `academic_years`;
TRUNCATE TABLE `semesters`;
TRUNCATE TABLE `sections`;
TRUNCATE TABLE `subjects`;
TRUNCATE TABLE `enrollments`;
TRUNCATE TABLE `faculty_assignments`;
TRUNCATE TABLE `classrooms`;
TRUNCATE TABLE `timetable`;
TRUNCATE TABLE `class_sessions`;
TRUNCATE TABLE `attendance_records`;
TRUNCATE TABLE `qr_tokens`;
TRUNCATE TABLE `leave_requests`;
TRUNCATE TABLE `notifications`;
TRUNCATE TABLE `audit_logs`;

-- 3. Default Institutional Attendance Settings
TRUNCATE TABLE `attendance_settings`;
INSERT INTO `attendance_settings` (`setting_key`, `setting_value`, `description`, `updated_by`) VALUES
('minimum_attendance_percentage', '75', 'Threshold percentage required for examination eligibility', 1),
('excused_counts_as_attended', '0', 'Whether EXCUSED status counts towards attended classes (1=Yes, 0=No)', 1),
('late_counts_as_attended', '1', 'Whether LATE status counts towards attended classes (1=Yes, 0=No)', 1),
('qr_token_validity_seconds', '45', 'Lifetime of each dynamic QR attendance token in seconds', 1);

-- 4. Initial Audit Log
INSERT INTO `audit_logs` (`user_id`, `action`, `entity`, `entity_id`, `reason`, `ip_address`) VALUES
(1, 'SYSTEM_INIT', 'system', 1, 'Clean system initialized for production', '127.0.0.1');

SET FOREIGN_KEY_CHECKS = 1;

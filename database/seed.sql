-- ========================================================
-- College Student Attendance Management System Seed Data
-- ========================================================

USE `college_attendance`;

SET FOREIGN_KEY_CHECKS = 0;

-- 1. Users (Passwords: Admin@123, Faculty@123, Student@123)
TRUNCATE TABLE `users`;
INSERT INTO `users` (`id`, `email`, `password_hash`, `role`, `is_active`) VALUES
(1, 'admin@college.edu', '$2b$10$kMs68bYptdhjfCpOeOHM6e6KeRj2mhFpk8eRJW0WL/Njtopv/08iq', 'admin', 1),
(2, 'faculty@college.edu', '$2b$10$85jTc6csFfo6irSXAFnMYO8pOSzBMLfGQusUGXBYgxlfTaiijR./C', 'faculty', 1),
(3, 'faculty2@college.edu', '$2b$10$85jTc6csFfo6irSXAFnMYO8pOSzBMLfGQusUGXBYgxlfTaiijR./C', 'faculty', 1),
(4, 'student@college.edu', '$2b$10$ufx2x7d7qamQUw.j0agWXO0g5WtEmf9H/gtjHva6ZFFmc.8PDFMRy', 'student', 1),
(5, 'student2@college.edu', '$2b$10$ufx2x7d7qamQUw.j0agWXO0g5WtEmf9H/gtjHva6ZFFmc.8PDFMRy', 'student', 1),
(6, 'student3@college.edu', '$2b$10$ufx2x7d7qamQUw.j0agWXO0g5WtEmf9H/gtjHva6ZFFmc.8PDFMRy', 'student', 1),
(7, 'student4@college.edu', '$2b$10$ufx2x7d7qamQUw.j0agWXO0g5WtEmf9H/gtjHva6ZFFmc.8PDFMRy', 'student', 1);

-- 2. Departments
TRUNCATE TABLE `departments`;
INSERT INTO `departments` (`id`, `code`, `name`, `description`) VALUES
(1, 'CSE', 'Computer Science & Engineering', 'Department of Computer Science and Software Engineering'),
(2, 'ECE', 'Electronics & Communication Engineering', 'Department of Electronics and Hardware Engineering'),
(3, 'MECH', 'Mechanical Engineering', 'Department of Mechanical and Industrial Engineering');

-- 3. Courses
TRUNCATE TABLE `courses`;
INSERT INTO `courses` (`id`, `department_id`, `code`, `name`, `duration_years`) VALUES
(1, 1, 'BTECH-CSE', 'Bachelor of Technology in Computer Science', 4),
(2, 2, 'BTECH-ECE', 'Bachelor of Technology in Electronics', 4);

-- 4. Academic Years
TRUNCATE TABLE `academic_years`;
INSERT INTO `academic_years` (`id`, `name`, `start_date`, `end_date`, `is_current`) VALUES
(1, '2026-2027', '2026-07-01', '2027-06-30', 1),
(2, '2025-2026', '2025-07-01', '2026-06-30', 0);

-- 5. Semesters
TRUNCATE TABLE `semesters`;
INSERT INTO `semesters` (`id`, `course_id`, `academic_year_id`, `semester_number`, `term`, `start_date`, `end_date`, `is_active`) VALUES
(1, 1, 1, 5, 'ODD', '2026-07-15', '2026-12-20', 1),
(2, 1, 1, 6, 'EVEN', '2027-01-10', '2027-05-30', 0);

-- 6. Sections
TRUNCATE TABLE `sections`;
INSERT INTO `sections` (`id`, `semester_id`, `name`, `capacity`) VALUES
(1, 1, 'Section A', 60),
(2, 1, 'Section B', 60);

-- 7. Faculty profiles
TRUNCATE TABLE `faculty`;
INSERT INTO `faculty` (`id`, `user_id`, `employee_id`, `first_name`, `last_name`, `designation`, `department_id`, `phone`, `qualification`) VALUES
(1, 2, 'FAC101', 'Alan', 'Turing', 'Associate Professor', 1, '+1-555-0101', 'Ph.D in Computer Science'),
(2, 3, 'FAC102', 'Grace', 'Hopper', 'Professor & HoD', 2, '+1-555-0102', 'Ph.D in Electrical Engineering');

-- 8. Students profiles
TRUNCATE TABLE `students`;
INSERT INTO `students` (`id`, `user_id`, `admission_number`, `roll_number`, `first_name`, `last_name`, `date_of_birth`, `gender`, `phone`, `department_id`, `current_course_id`, `current_semester_id`, `current_section_id`) VALUES
(1, 4, 'ADM2024001', 'CS2401', 'John', 'Doe', '2004-05-14', 'MALE', '+1-555-0201', 1, 1, 1, 1),
(2, 5, 'ADM2024002', 'CS2402', 'Jane', 'Smith', '2004-08-22', 'FEMALE', '+1-555-0202', 1, 1, 1, 1),
(3, 6, 'ADM2024003', 'CS2403', 'Bob', 'Wilson', '2003-11-10', 'MALE', '+1-555-0203', 1, 1, 1, 1),
(4, 7, 'ADM2024004', 'CS2404', 'Alice', 'Brown', '2004-02-18', 'FEMALE', '+1-555-0204', 1, 1, 1, 1);

-- 9. Subjects
TRUNCATE TABLE `subjects`;
INSERT INTO `subjects` (`id`, `department_id`, `course_id`, `semester_number`, `code`, `name`, `type`, `credits`) VALUES
(1, 1, 1, 5, 'CS501', 'Database Management Systems', 'THEORY', 4),
(2, 1, 1, 5, 'CS502', 'Operating Systems', 'THEORY', 4),
(3, 1, 1, 5, 'CS503', 'Computer Networks', 'THEORY', 3),
(4, 1, 1, 5, 'CS504', 'Web Technologies', 'PRACTICAL', 3),
(5, 1, 1, 5, 'CS505', 'Artificial Intelligence', 'THEORY', 3);

-- 10. Enrollments
TRUNCATE TABLE `enrollments`;
INSERT INTO `enrollments` (`student_id`, `subject_id`, `semester_id`, `section_id`, `status`) VALUES
(1, 1, 1, 1, 'ACTIVE'), (1, 2, 1, 1, 'ACTIVE'), (1, 3, 1, 1, 'ACTIVE'), (1, 4, 1, 1, 'ACTIVE'), (1, 5, 1, 1, 'ACTIVE'),
(2, 1, 1, 1, 'ACTIVE'), (2, 2, 1, 1, 'ACTIVE'), (2, 3, 1, 1, 'ACTIVE'), (2, 4, 1, 1, 'ACTIVE'), (2, 5, 1, 1, 'ACTIVE'),
(3, 1, 1, 1, 'ACTIVE'), (3, 2, 1, 1, 'ACTIVE'), (3, 3, 1, 1, 'ACTIVE'), (3, 4, 1, 1, 'ACTIVE'), (3, 5, 1, 1, 'ACTIVE'),
(4, 1, 1, 1, 'ACTIVE'), (4, 2, 1, 1, 'ACTIVE'), (4, 3, 1, 1, 'ACTIVE'), (4, 4, 1, 1, 'ACTIVE'), (4, 5, 1, 1, 'ACTIVE');

-- 11. Faculty Assignments
TRUNCATE TABLE `faculty_assignments`;
INSERT INTO `faculty_assignments` (`faculty_id`, `subject_id`, `section_id`, `academic_year_id`, `semester_id`) VALUES
(1, 1, 1, 1, 1), -- Dr. Alan Turing -> CS501, Section A
(1, 4, 1, 1, 1), -- Dr. Alan Turing -> CS504, Section A
(2, 3, 1, 1, 1); -- Prof. Grace Hopper -> CS503, Section A

-- 12. Classrooms
TRUNCATE TABLE `classrooms`;
INSERT INTO `classrooms` (`id`, `room_number`, `building`, `capacity`, `type`) VALUES
(1, 'Room 301', 'Academic Block A', 70, 'LECTURE_HALL'),
(2, 'Lab 204', 'Computing Center', 40, 'COMPUTER_LAB'),
(3, 'Hall 101', 'Central Block', 120, 'AUDITORIUM');

-- 13. Timetable
TRUNCATE TABLE `timetable`;
INSERT INTO `timetable` (`subject_id`, `section_id`, `faculty_id`, `classroom_id`, `day_of_week`, `start_time`, `end_time`) VALUES
(1, 1, 1, 1, 'MONDAY', '09:00:00', '10:00:00'),
(4, 1, 1, 2, 'MONDAY', '11:15:00', '12:15:00'),
(1, 1, 1, 1, 'TUESDAY', '09:00:00', '10:00:00'),
(3, 1, 2, 1, 'TUESDAY', '10:00:00', '11:00:00'),
(4, 1, 1, 2, 'WEDNESDAY', '09:00:00', '10:00:00'),
(1, 1, 1, 1, 'THURSDAY', '09:00:00', '10:00:00'),
(4, 1, 1, 2, 'FRIDAY', '09:00:00', '10:00:00');

-- 14. Class Sessions (Historical Conducted Sessions)
TRUNCATE TABLE `class_sessions`;
INSERT INTO `class_sessions` (`id`, `timetable_id`, `faculty_id`, `subject_id`, `section_id`, `classroom_id`, `session_date`, `start_time`, `end_time`, `topic`, `session_type`, `status`, `attendance_mode`, `finalized_at`) VALUES
(1, 1, 1, 1, 1, 1, '2026-11-16', '09:00:00', '10:00:00', 'Relational Algebra & Normalization', 'REGULAR', 'COMPLETED', 'MANUAL', '2026-11-16 10:05:00'),
(2, 2, 1, 4, 1, 2, '2026-11-16', '11:15:00', '12:15:00', 'React Hooks and Component Lifecycle', 'PRACTICAL', 'COMPLETED', 'QR', '2026-11-16 12:20:00'),
(3, 3, 1, 1, 1, 1, '2026-11-17', '09:00:00', '10:00:00', 'SQL Indexing & Query Optimization', 'REGULAR', 'COMPLETED', 'MANUAL', '2026-11-17 10:02:00'),
(4, 5, 1, 4, 1, 2, '2026-11-18', '09:00:00', '10:00:00', 'Express Middleware & Routing', 'PRACTICAL', 'COMPLETED', 'QR', '2026-11-18 10:05:00'),
(5, 6, 1, 1, 1, 1, '2026-11-19', '09:00:00', '10:00:00', 'ACID Properties and Transactions', 'REGULAR', 'COMPLETED', 'MANUAL', '2026-11-19 10:03:00'),
(6, 7, 1, 4, 1, 2, '2026-11-20', '09:00:00', '10:00:00', 'JWT Authentication & Security', 'PRACTICAL', 'COMPLETED', 'QR', '2026-11-20 10:04:00'),
(7, 1, 1, 1, 1, 1, '2026-11-23', '09:00:00', '10:00:00', 'Concurrency Control & 2PL', 'REGULAR', 'COMPLETED', 'MANUAL', '2026-11-23 10:05:00'),
(8, 2, 1, 4, 1, 2, '2026-11-23', '11:15:00', '12:15:00', 'RESTful API Design Standards', 'PRACTICAL', 'COMPLETED', 'QR', '2026-11-23 12:18:00'),
(9, 3, 1, 1, 1, 1, '2026-11-24', '09:00:00', '10:00:00', 'Distributed Databases & Replication', 'REGULAR', 'COMPLETED', 'MANUAL', '2026-11-24 10:02:00'),
(10, 5, 1, 4, 1, 2, '2026-11-25', '09:00:00', '10:00:00', 'Fullstack Integration & Deployment', 'PRACTICAL', 'COMPLETED', 'QR', '2026-11-25 10:05:00');

-- 15. Attendance Records
TRUNCATE TABLE `attendance_records`;
-- Session 1
INSERT INTO `attendance_records` (`session_id`, `student_id`, `status`, `marked_mode`, `updated_by`) VALUES
(1, 1, 'PRESENT', 'MANUAL', 2), (1, 2, 'PRESENT', 'MANUAL', 2), (1, 3, 'ABSENT', 'MANUAL', 2), (1, 4, 'PRESENT', 'MANUAL', 2);
-- Session 2
INSERT INTO `attendance_records` (`session_id`, `student_id`, `status`, `marked_mode`, `updated_by`) VALUES
(2, 1, 'PRESENT', 'QR', 2), (2, 2, 'PRESENT', 'QR', 2), (2, 3, 'LATE', 'QR', 2), (2, 4, 'PRESENT', 'QR', 2);
-- Session 3
INSERT INTO `attendance_records` (`session_id`, `student_id`, `status`, `marked_mode`, `updated_by`) VALUES
(3, 1, 'PRESENT', 'MANUAL', 2), (3, 2, 'PRESENT', 'MANUAL', 2), (3, 3, 'ABSENT', 'MANUAL', 2), (3, 4, 'PRESENT', 'MANUAL', 2);
-- Session 4
INSERT INTO `attendance_records` (`session_id`, `student_id`, `status`, `marked_mode`, `updated_by`) VALUES
(4, 1, 'PRESENT', 'QR', 2), (4, 2, 'PRESENT', 'QR', 2), (4, 3, 'ABSENT', 'QR', 2), (4, 4, 'LATE', 'QR', 2);
-- Session 5
INSERT INTO `attendance_records` (`session_id`, `student_id`, `status`, `marked_mode`, `updated_by`) VALUES
(5, 1, 'LATE', 'MANUAL', 2), (5, 2, 'PRESENT', 'MANUAL', 2), (5, 3, 'ABSENT', 'MANUAL', 2), (5, 4, 'PRESENT', 'MANUAL', 2);
-- Session 6
INSERT INTO `attendance_records` (`session_id`, `student_id`, `status`, `marked_mode`, `updated_by`) VALUES
(6, 1, 'PRESENT', 'QR', 2), (6, 2, 'PRESENT', 'QR', 2), (6, 3, 'EXCUSED', 'QR', 2), (6, 4, 'PRESENT', 'QR', 2);
-- Session 7
INSERT INTO `attendance_records` (`session_id`, `student_id`, `status`, `marked_mode`, `updated_by`) VALUES
(7, 1, 'PRESENT', 'MANUAL', 2), (7, 2, 'PRESENT', 'MANUAL', 2), (7, 3, 'ABSENT', 'MANUAL', 2), (7, 4, 'PRESENT', 'MANUAL', 2);
-- Session 8
INSERT INTO `attendance_records` (`session_id`, `student_id`, `status`, `marked_mode`, `updated_by`) VALUES
(8, 1, 'PRESENT', 'QR', 2), (8, 2, 'PRESENT', 'QR', 2), (8, 3, 'PRESENT', 'QR', 2), (8, 4, 'PRESENT', 'QR', 2);
-- Session 9
INSERT INTO `attendance_records` (`session_id`, `student_id`, `status`, `marked_mode`, `updated_by`) VALUES
(9, 1, 'PRESENT', 'MANUAL', 2), (9, 2, 'PRESENT', 'MANUAL', 2), (9, 3, 'ABSENT', 'MANUAL', 2), (9, 4, 'LATE', 'MANUAL', 2);
-- Session 10
INSERT INTO `attendance_records` (`session_id`, `student_id`, `status`, `marked_mode`, `updated_by`) VALUES
(10, 1, 'PRESENT', 'QR', 2), (10, 2, 'PRESENT', 'QR', 2), (10, 3, 'PRESENT', 'QR', 2), (10, 4, 'PRESENT', 'QR', 2);

-- 16. Attendance Settings
TRUNCATE TABLE `attendance_settings`;
INSERT INTO `attendance_settings` (`setting_key`, `setting_value`, `description`, `updated_by`) VALUES
('minimum_attendance_percentage', '75', 'Threshold percentage required for examination eligibility', 1),
('excused_counts_as_attended', '0', 'Whether EXCUSED status counts towards attended classes (1=Yes, 0=No)', 1),
('late_counts_as_attended', '1', 'Whether LATE status counts towards attended classes (1=Yes, 0=No)', 1),
('qr_token_validity_seconds', '45', 'Lifetime of each dynamic QR attendance token in seconds', 1);

-- 17. Leave Requests
TRUNCATE TABLE `leave_requests`;
INSERT INTO `leave_requests` (`student_id`, `from_date`, `to_date`, `reason`, `status`, `reviewed_by`, `reviewed_at`, `comments`) VALUES
(3, '2026-11-26', '2026-11-28', 'Severe viral flu and medical rest advised by doctor', 'APPROVED', 1, '2026-11-26 14:00:00', 'Medical certificate verified. Approved.');

-- 18. Notifications
TRUNCATE TABLE `notifications`;
INSERT INTO `notifications` (`user_id`, `title`, `message`, `type`, `is_read`, `link`) VALUES
(6, 'Low Attendance Warning', 'Your attendance in CS501 Database Management Systems is currently below 75%. Please meet your faculty advisor.', 'ALERT', 0, '/student/attendance'),
(4, 'Session Finalized', 'Attendance for CS504 Web Technologies session on 2026-11-25 has been finalized.', 'INFO', 1, '/student/attendance'),
(2, 'Class Timetable Updated', 'Your lecture schedule for Semester 5 Section A has been published.', 'INFO', 0, '/faculty/timetable');

-- 19. Audit Logs
TRUNCATE TABLE `audit_logs`;
INSERT INTO `audit_logs` (`user_id`, `action`, `entity`, `entity_id`, `reason`, `ip_address`) VALUES
(2, 'FINALIZE_ATTENDANCE', 'class_sessions', 10, 'Completed Web Technologies practical attendance', '127.0.0.1'),
(1, 'APPROVE_LEAVE', 'leave_requests', 1, 'Approved Bob Wilson sick leave', '127.0.0.1');

SET FOREIGN_KEY_CHECKS = 1;

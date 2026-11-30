-- ========================================================
-- College Student Attendance Management System
-- Foundation & Master Seed Data
-- Populates all dropdowns, select menus, checklists & roles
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

-- 2. Departments (Populates Department Dropdowns)
TRUNCATE TABLE `departments`;
INSERT INTO `departments` (`id`, `code`, `name`, `description`) VALUES
(1, 'CSE', 'Computer Science & Engineering', 'Department of Computer Science and Software Engineering'),
(2, 'ECE', 'Electronics & Communication Engineering', 'Department of Electronics and Hardware Engineering'),
(3, 'MECH', 'Mechanical Engineering', 'Department of Mechanical and Industrial Engineering'),
(4, 'CIVIL', 'Civil Engineering', 'Department of Civil and Infrastructure Engineering');

-- 3. Courses (Populates Course Dropdowns)
TRUNCATE TABLE `courses`;
INSERT INTO `courses` (`id`, `department_id`, `code`, `name`, `duration_years`) VALUES
(1, 1, 'BTECH-CSE', 'Bachelor of Technology in Computer Science', 4),
(2, 2, 'BTECH-ECE', 'Bachelor of Technology in Electronics', 4),
(3, 3, 'BTECH-MECH', 'Bachelor of Technology in Mechanical Engineering', 4),
(4, 1, 'MCA', 'Master of Computer Applications', 2);

-- 4. Academic Years (Populates Academic Year Dropdowns)
TRUNCATE TABLE `academic_years`;
INSERT INTO `academic_years` (`id`, `name`, `start_date`, `end_date`, `is_current`) VALUES
(1, '2026-2027', '2026-07-01', '2027-06-30', 1),
(2, '2025-2026', '2025-07-01', '2026-06-30', 0);

-- 5. Semesters (Populates Semester Dropdowns)
TRUNCATE TABLE `semesters`;
INSERT INTO `semesters` (`id`, `course_id`, `academic_year_id`, `semester_number`, `term`, `start_date`, `end_date`, `is_active`) VALUES
(1, 1, 1, 5, 'ODD', '2026-07-15', '2026-12-20', 1),
(2, 1, 1, 6, 'EVEN', '2027-01-10', '2027-05-30', 0),
(3, 1, 1, 3, 'ODD', '2026-07-15', '2026-12-20', 1),
(4, 2, 1, 5, 'ODD', '2026-07-15', '2026-12-20', 1);

-- 6. Sections (Populates Section Dropdowns)
TRUNCATE TABLE `sections`;
INSERT INTO `sections` (`id`, `semester_id`, `name`, `capacity`) VALUES
(1, 1, 'Section A', 60),
(2, 1, 'Section B', 60),
(3, 3, 'Section A', 60);

-- 7. Faculty Profiles (Populates Faculty Dropdowns in Assignments & Timetable)
TRUNCATE TABLE `faculty`;
INSERT INTO `faculty` (`id`, `user_id`, `employee_id`, `first_name`, `last_name`, `designation`, `department_id`, `phone`, `qualification`) VALUES
(1, 2, 'FAC101', 'Alan', 'Turing', 'Associate Professor', 1, '+1-555-0101', 'Ph.D in Computer Science'),
(2, 3, 'FAC102', 'Grace', 'Hopper', 'Professor & HoD', 2, '+1-555-0102', 'Ph.D in Electrical Engineering');

-- 8. Student Profiles (Populates Students in Attendance Checklists)
TRUNCATE TABLE `students`;
INSERT INTO `students` (`id`, `user_id`, `admission_number`, `roll_number`, `first_name`, `last_name`, `date_of_birth`, `gender`, `phone`, `department_id`, `current_course_id`, `current_semester_id`, `current_section_id`) VALUES
(1, 4, 'ADM2024001', 'CS2401', 'John', 'Doe', '2004-05-14', 'MALE', '+1-555-0201', 1, 1, 1, 1),
(2, 5, 'ADM2024002', 'CS2402', 'Jane', 'Smith', '2004-08-22', 'FEMALE', '+1-555-0202', 1, 1, 1, 1),
(3, 6, 'ADM2024003', 'CS2403', 'Bob', 'Wilson', '2003-11-10', 'MALE', '+1-555-0203', 1, 1, 1, 1),
(4, 7, 'ADM2024004', 'CS2404', 'Alice', 'Brown', '2004-02-18', 'FEMALE', '+1-555-0204', 1, 1, 1, 1);

-- 9. Subjects (Populates Subject Dropdowns)
TRUNCATE TABLE `subjects`;
INSERT INTO `subjects` (`id`, `department_id`, `course_id`, `semester_number`, `code`, `name`, `type`, `credits`) VALUES
(1, 1, 1, 5, 'CS501', 'Database Management Systems', 'THEORY', 4),
(2, 1, 1, 5, 'CS502', 'Operating Systems', 'THEORY', 4),
(3, 1, 1, 5, 'CS503', 'Computer Networks', 'THEORY', 3),
(4, 1, 1, 5, 'CS504', 'Web Technologies', 'PRACTICAL', 3),
(5, 1, 1, 5, 'CS505', 'Artificial Intelligence', 'THEORY', 3),
(6, 2, 2, 5, 'EC501', 'Digital Signal Processing', 'THEORY', 4);

-- 10. Enrollments (Links students to subjects & sections)
TRUNCATE TABLE `enrollments`;
INSERT INTO `enrollments` (`student_id`, `subject_id`, `semester_id`, `section_id`, `status`) VALUES
(1, 1, 1, 1, 'ACTIVE'), (1, 2, 1, 1, 'ACTIVE'), (1, 3, 1, 1, 'ACTIVE'), (1, 4, 1, 1, 'ACTIVE'), (1, 5, 1, 1, 'ACTIVE'),
(2, 1, 1, 1, 'ACTIVE'), (2, 2, 1, 1, 'ACTIVE'), (2, 3, 1, 1, 'ACTIVE'), (2, 4, 1, 1, 'ACTIVE'), (2, 5, 1, 1, 'ACTIVE'),
(3, 1, 1, 1, 'ACTIVE'), (3, 2, 1, 1, 'ACTIVE'), (3, 3, 1, 1, 'ACTIVE'), (3, 4, 1, 1, 'ACTIVE'), (3, 5, 1, 1, 'ACTIVE'),
(4, 1, 1, 1, 'ACTIVE'), (4, 2, 1, 1, 'ACTIVE'), (4, 3, 1, 1, 'ACTIVE'), (4, 4, 1, 1, 'ACTIVE'), (4, 5, 1, 1, 'ACTIVE');

-- 11. Faculty Assignments (Populates Faculty Assigned Class/Section Dropdowns)
TRUNCATE TABLE `faculty_assignments`;
INSERT INTO `faculty_assignments` (`faculty_id`, `subject_id`, `section_id`, `academic_year_id`, `semester_id`) VALUES
(1, 1, 1, 1, 1), -- Dr. Alan Turing -> CS501 (DBMS), Section A
(1, 4, 1, 1, 1), -- Dr. Alan Turing -> CS504 (Web Tech), Section A
(2, 3, 1, 1, 1); -- Prof. Grace Hopper -> CS503 (Networks), Section A

-- 12. Classrooms (Populates Classroom/Room Dropdowns)
TRUNCATE TABLE `classrooms`;
INSERT INTO `classrooms` (`id`, `room_number`, `building`, `capacity`, `type`) VALUES
(1, 'Room 301', 'Academic Block A', 70, 'LECTURE_HALL'),
(2, 'Room 302', 'Academic Block A', 70, 'LECTURE_HALL'),
(3, 'Lab 204', 'Computing Center', 40, 'COMPUTER_LAB'),
(4, 'Hall 101', 'Central Block', 120, 'AUDITORIUM');

-- 13. Timetable (Populates Today's Schedule and Class Sessions Dropdown)
TRUNCATE TABLE `timetable`;
INSERT INTO `timetable` (`subject_id`, `section_id`, `faculty_id`, `classroom_id`, `day_of_week`, `start_time`, `end_time`) VALUES
(1, 1, 1, 1, 'MONDAY', '09:00:00', '10:00:00'),
(4, 1, 1, 3, 'MONDAY', '11:15:00', '12:15:00'),
(1, 1, 1, 1, 'TUESDAY', '09:00:00', '10:00:00'),
(3, 1, 2, 1, 'TUESDAY', '10:00:00', '11:00:00'),
(4, 1, 1, 3, 'WEDNESDAY', '09:00:00', '10:00:00'),
(1, 1, 1, 1, 'THURSDAY', '09:00:00', '10:00:00'),
(4, 1, 1, 3, 'FRIDAY', '09:00:00', '10:00:00');

-- 14. Clear dynamic runtime tables (Leaves, Sessions, QR, Notifications, Logs)
TRUNCATE TABLE `class_sessions`;
TRUNCATE TABLE `attendance_records`;
TRUNCATE TABLE `qr_tokens`;
TRUNCATE TABLE `leave_requests`;
TRUNCATE TABLE `notifications`;
TRUNCATE TABLE `audit_logs`;

-- 15. Default Institutional Attendance Settings (Populates Setting Toggles & Inputs)
TRUNCATE TABLE `attendance_settings`;
INSERT INTO `attendance_settings` (`setting_key`, `setting_value`, `description`, `updated_by`) VALUES
('minimum_attendance_percentage', '75', 'Threshold percentage required for examination eligibility', 1),
('excused_counts_as_attended', '0', 'Whether EXCUSED status counts towards attended classes (1=Yes, 0=No)', 1),
('late_counts_as_attended', '1', 'Whether LATE status counts towards attended classes (1=Yes, 0=No)', 1),
('qr_token_validity_seconds', '45', 'Lifetime of each dynamic QR attendance token in seconds', 1);

-- Initial audit log
INSERT INTO `audit_logs` (`user_id`, `action`, `entity`, `entity_id`, `reason`, `ip_address`) VALUES
(1, 'SYSTEM_INIT', 'system', 1, 'Master dropdown and foundational data seeded', '127.0.0.1');

SET FOREIGN_KEY_CHECKS = 1;

-- ============================================================================
-- College Attendance Management System
-- Database: attendance_db
-- Target Platform: TiDB Cloud Serverless / MySQL 8.0+
-- Compatibility: 100% MySQL compatible, ACID compliant, UTF8MB4
-- ============================================================================

CREATE DATABASE IF NOT EXISTS `attendance_db`
  DEFAULT CHARACTER SET utf8mb4
  DEFAULT COLLATE utf8mb4_unicode_ci;

USE `attendance_db`;

-- Temporarily disable foreign key checks during initialization
SET FOREIGN_KEY_CHECKS = 0;

-- ============================================================================
-- 1. USERS TABLE (Authentication & Base Role)
-- ============================================================================
CREATE TABLE IF NOT EXISTS `users` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `email` VARCHAR(255) NOT NULL UNIQUE,
  `password_hash` VARCHAR(255) NOT NULL,
  `role` ENUM('admin', 'faculty', 'student') NOT NULL,
  `is_active` TINYINT(1) NOT NULL DEFAULT 1,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX `idx_users_role` (`role`),
  INDEX `idx_users_email` (`email`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- 2. DEPARTMENTS TABLE
-- ============================================================================
CREATE TABLE IF NOT EXISTS `departments` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `code` VARCHAR(50) NOT NULL UNIQUE,
  `name` VARCHAR(255) NOT NULL,
  `description` TEXT NULL,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX `idx_dept_code` (`code`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- 3. COURSES TABLE
-- ============================================================================
CREATE TABLE IF NOT EXISTS `courses` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `department_id` INT NOT NULL,
  `code` VARCHAR(50) NOT NULL UNIQUE,
  `name` VARCHAR(255) NOT NULL,
  `duration_years` INT NOT NULL DEFAULT 4,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (`department_id`) REFERENCES `departments`(`id`) ON DELETE RESTRICT,
  INDEX `idx_courses_dept` (`department_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- 4. ACADEMIC YEARS TABLE
-- ============================================================================
CREATE TABLE IF NOT EXISTS `academic_years` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `name` VARCHAR(50) NOT NULL UNIQUE,
  `start_date` DATE NOT NULL,
  `end_date` DATE NOT NULL,
  `is_current` TINYINT(1) NOT NULL DEFAULT 0,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- 5. SEMESTERS TABLE
-- ============================================================================
CREATE TABLE IF NOT EXISTS `semesters` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `course_id` INT NOT NULL,
  `academic_year_id` INT NOT NULL,
  `semester_number` INT NOT NULL,
  `term` ENUM('ODD', 'EVEN') NOT NULL DEFAULT 'ODD',
  `start_date` DATE NOT NULL,
  `end_date` DATE NOT NULL,
  `is_active` TINYINT(1) NOT NULL DEFAULT 0,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (`course_id`) REFERENCES `courses`(`id`) ON DELETE CASCADE,
  FOREIGN KEY (`academic_year_id`) REFERENCES `academic_years`(`id`) ON DELETE RESTRICT,
  UNIQUE KEY `uq_course_year_sem` (`course_id`, `academic_year_id`, `semester_number`),
  INDEX `idx_sem_active` (`is_active`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- 6. SECTIONS TABLE
-- ============================================================================
CREATE TABLE IF NOT EXISTS `sections` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `semester_id` INT NOT NULL,
  `name` VARCHAR(50) NOT NULL,
  `capacity` INT NOT NULL DEFAULT 60,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (`semester_id`) REFERENCES `semesters`(`id`) ON DELETE CASCADE,
  UNIQUE KEY `uq_sem_section` (`semester_id`, `name`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- 7. STUDENTS TABLE (Student Profiles)
-- ============================================================================
CREATE TABLE IF NOT EXISTS `students` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `user_id` INT NOT NULL UNIQUE,
  `admission_number` VARCHAR(100) NOT NULL UNIQUE,
  `roll_number` VARCHAR(100) NOT NULL UNIQUE,
  `first_name` VARCHAR(100) NOT NULL,
  `last_name` VARCHAR(100) NOT NULL,
  `date_of_birth` DATE NULL,
  `gender` ENUM('MALE', 'FEMALE', 'OTHER') DEFAULT 'OTHER',
  `phone` VARCHAR(50) NULL,
  `department_id` INT NOT NULL,
  `current_course_id` INT NOT NULL,
  `current_semester_id` INT NOT NULL,
  `current_section_id` INT NOT NULL,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE,
  FOREIGN KEY (`department_id`) REFERENCES `departments`(`id`) ON DELETE RESTRICT,
  FOREIGN KEY (`current_course_id`) REFERENCES `courses`(`id`) ON DELETE RESTRICT,
  FOREIGN KEY (`current_semester_id`) REFERENCES `semesters`(`id`) ON DELETE RESTRICT,
  FOREIGN KEY (`current_section_id`) REFERENCES `sections`(`id`) ON DELETE RESTRICT,
  INDEX `idx_students_roll` (`roll_number`),
  INDEX `idx_students_sec` (`current_section_id`),
  INDEX `idx_students_sem` (`current_semester_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- 8. FACULTY TABLE (Faculty Profiles)
-- ============================================================================
CREATE TABLE IF NOT EXISTS `faculty` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `user_id` INT NOT NULL UNIQUE,
  `employee_id` VARCHAR(100) NOT NULL UNIQUE,
  `first_name` VARCHAR(100) NOT NULL,
  `last_name` VARCHAR(100) NOT NULL,
  `designation` VARCHAR(100) NOT NULL DEFAULT 'Assistant Professor',
  `department_id` INT NOT NULL,
  `phone` VARCHAR(50) NULL,
  `qualification` VARCHAR(100) NULL,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE,
  FOREIGN KEY (`department_id`) REFERENCES `departments`(`id`) ON DELETE RESTRICT,
  INDEX `idx_faculty_emp` (`employee_id`),
  INDEX `idx_faculty_dept` (`department_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- 9. SUBJECTS TABLE
-- ============================================================================
CREATE TABLE IF NOT EXISTS `subjects` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `department_id` INT NOT NULL,
  `course_id` INT NOT NULL,
  `semester_number` INT NOT NULL,
  `code` VARCHAR(50) NOT NULL UNIQUE,
  `name` VARCHAR(255) NOT NULL,
  `type` ENUM('THEORY', 'PRACTICAL', 'TUTORIAL') NOT NULL DEFAULT 'THEORY',
  `credits` INT NOT NULL DEFAULT 3,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (`department_id`) REFERENCES `departments`(`id`) ON DELETE RESTRICT,
  FOREIGN KEY (`course_id`) REFERENCES `courses`(`id`) ON DELETE CASCADE,
  INDEX `idx_subjects_code` (`code`),
  INDEX `idx_subjects_sem` (`course_id`, `semester_number`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- 10. ENROLLMENTS TABLE (Student Subject Enrollments)
-- ============================================================================
CREATE TABLE IF NOT EXISTS `enrollments` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `student_id` INT NOT NULL,
  `subject_id` INT NOT NULL,
  `semester_id` INT NOT NULL,
  `section_id` INT NOT NULL,
  `status` ENUM('ACTIVE', 'DROPPED', 'COMPLETED') NOT NULL DEFAULT 'ACTIVE',
  `enrolled_at` DATETIME DEFAULT CURRENT_TIMESTAMP,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (`student_id`) REFERENCES `students`(`id`) ON DELETE CASCADE,
  FOREIGN KEY (`subject_id`) REFERENCES `subjects`(`id`) ON DELETE CASCADE,
  FOREIGN KEY (`semester_id`) REFERENCES `semesters`(`id`) ON DELETE RESTRICT,
  FOREIGN KEY (`section_id`) REFERENCES `sections`(`id`) ON DELETE RESTRICT,
  UNIQUE KEY `uq_student_subject_sem` (`student_id`, `subject_id`, `semester_id`),
  INDEX `idx_enrollment_sec` (`section_id`, `subject_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- 11. FACULTY ASSIGNMENTS TABLE (Subject + Section Teaching Assignments)
-- ============================================================================
CREATE TABLE IF NOT EXISTS `faculty_assignments` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `faculty_id` INT NOT NULL,
  `subject_id` INT NOT NULL,
  `section_id` INT NOT NULL,
  `academic_year_id` INT NOT NULL,
  `semester_id` INT NOT NULL,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (`faculty_id`) REFERENCES `faculty`(`id`) ON DELETE CASCADE,
  FOREIGN KEY (`subject_id`) REFERENCES `subjects`(`id`) ON DELETE CASCADE,
  FOREIGN KEY (`section_id`) REFERENCES `sections`(`id`) ON DELETE CASCADE,
  FOREIGN KEY (`academic_year_id`) REFERENCES `academic_years`(`id`) ON DELETE RESTRICT,
  FOREIGN KEY (`semester_id`) REFERENCES `semesters`(`id`) ON DELETE RESTRICT,
  UNIQUE KEY `uq_faculty_subject_section_sem` (`faculty_id`, `subject_id`, `section_id`, `semester_id`),
  INDEX `idx_fa_faculty` (`faculty_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- 12. CLASSROOMS TABLE
-- ============================================================================
CREATE TABLE IF NOT EXISTS `classrooms` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `room_number` VARCHAR(50) NOT NULL UNIQUE,
  `building` VARCHAR(100) NOT NULL,
  `capacity` INT NOT NULL DEFAULT 60,
  `type` VARCHAR(50) NOT NULL DEFAULT 'LECTURE_HALL',
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- 13. TIMETABLE TABLE
-- ============================================================================
CREATE TABLE IF NOT EXISTS `timetable` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `subject_id` INT NOT NULL,
  `section_id` INT NOT NULL,
  `faculty_id` INT NOT NULL,
  `classroom_id` INT NULL,
  `day_of_week` ENUM('MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY') NOT NULL,
  `start_time` TIME NOT NULL,
  `end_time` TIME NOT NULL,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (`subject_id`) REFERENCES `subjects`(`id`) ON DELETE CASCADE,
  FOREIGN KEY (`section_id`) REFERENCES `sections`(`id`) ON DELETE CASCADE,
  FOREIGN KEY (`faculty_id`) REFERENCES `faculty`(`id`) ON DELETE CASCADE,
  FOREIGN KEY (`classroom_id`) REFERENCES `classrooms`(`id`) ON DELETE SET NULL,
  INDEX `idx_timetable_day` (`day_of_week`),
  INDEX `idx_timetable_sec` (`section_id`),
  INDEX `idx_timetable_faculty` (`faculty_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- 14. CLASS SESSIONS TABLE
-- ============================================================================
CREATE TABLE IF NOT EXISTS `class_sessions` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `timetable_id` INT NULL,
  `faculty_id` INT NOT NULL,
  `subject_id` INT NOT NULL,
  `section_id` INT NOT NULL,
  `classroom_id` INT NULL,
  `session_date` DATE NOT NULL,
  `start_time` TIME NOT NULL,
  `end_time` TIME NULL,
  `topic` VARCHAR(255) NULL,
  `session_type` ENUM('REGULAR', 'EXTRA', 'PRACTICAL') NOT NULL DEFAULT 'REGULAR',
  `status` ENUM('SCHEDULED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED') NOT NULL DEFAULT 'SCHEDULED',
  `attendance_mode` ENUM('MANUAL', 'QR', 'HYBRID') NOT NULL DEFAULT 'MANUAL',
  `finalized_at` DATETIME NULL,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (`timetable_id`) REFERENCES `timetable`(`id`) ON DELETE SET NULL,
  FOREIGN KEY (`faculty_id`) REFERENCES `faculty`(`id`) ON DELETE RESTRICT,
  FOREIGN KEY (`subject_id`) REFERENCES `subjects`(`id`) ON DELETE RESTRICT,
  FOREIGN KEY (`section_id`) REFERENCES `sections`(`id`) ON DELETE RESTRICT,
  FOREIGN KEY (`classroom_id`) REFERENCES `classrooms`(`id`) ON DELETE SET NULL,
  INDEX `idx_session_date` (`session_date`),
  INDEX `idx_session_status` (`status`),
  INDEX `idx_session_subject_sec` (`subject_id`, `section_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- 15. ATTENDANCE RECORDS TABLE
-- ============================================================================
CREATE TABLE IF NOT EXISTS `attendance_records` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `session_id` INT NOT NULL,
  `student_id` INT NOT NULL,
  `status` ENUM('PRESENT', 'ABSENT', 'LATE', 'EXCUSED', 'UNMARKED') NOT NULL DEFAULT 'UNMARKED',
  `marked_mode` ENUM('MANUAL', 'QR', 'SYSTEM') NOT NULL DEFAULT 'MANUAL',
  `remarks` VARCHAR(255) NULL,
  `marked_at` DATETIME DEFAULT CURRENT_TIMESTAMP,
  `updated_by` INT NULL,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (`session_id`) REFERENCES `class_sessions`(`id`) ON DELETE CASCADE,
  FOREIGN KEY (`student_id`) REFERENCES `students`(`id`) ON DELETE CASCADE,
  FOREIGN KEY (`updated_by`) REFERENCES `users`(`id`) ON DELETE SET NULL,
  UNIQUE KEY `uq_session_student` (`session_id`, `student_id`),
  INDEX `idx_att_status` (`status`),
  INDEX `idx_att_student` (`student_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- 16. QR TOKENS TABLE (Dynamic Rolling QR Attendance)
-- ============================================================================
CREATE TABLE IF NOT EXISTS `qr_tokens` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `session_id` INT NOT NULL,
  `token_hash` VARCHAR(255) NOT NULL UNIQUE,
  `expires_at` DATETIME NOT NULL,
  `is_active` TINYINT(1) NOT NULL DEFAULT 1,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (`session_id`) REFERENCES `class_sessions`(`id`) ON DELETE CASCADE,
  INDEX `idx_qr_token_hash` (`token_hash`),
  INDEX `idx_qr_expires` (`expires_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- 17. LEAVE REQUESTS TABLE
-- ============================================================================
CREATE TABLE IF NOT EXISTS `leave_requests` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `student_id` INT NOT NULL,
  `from_date` DATE NOT NULL,
  `to_date` DATE NOT NULL,
  `reason` TEXT NOT NULL,
  `status` ENUM('PENDING', 'APPROVED', 'REJECTED') NOT NULL DEFAULT 'PENDING',
  `reviewed_by` INT NULL,
  `reviewed_at` DATETIME NULL,
  `comments` TEXT NULL,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (`student_id`) REFERENCES `students`(`id`) ON DELETE CASCADE,
  FOREIGN KEY (`reviewed_by`) REFERENCES `users`(`id`) ON DELETE SET NULL,
  INDEX `idx_leave_student` (`student_id`),
  INDEX `idx_leave_status` (`status`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- 18. NOTIFICATIONS TABLE
-- ============================================================================
CREATE TABLE IF NOT EXISTS `notifications` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `user_id` INT NOT NULL,
  `title` VARCHAR(255) NOT NULL,
  `message` TEXT NOT NULL,
  `type` ENUM('INFO', 'WARNING', 'ALERT', 'SUCCESS') NOT NULL DEFAULT 'INFO',
  `is_read` TINYINT(1) NOT NULL DEFAULT 0,
  `link` VARCHAR(255) NULL,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE,
  INDEX `idx_notif_user` (`user_id`, `is_read`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- 19. AUDIT LOGS TABLE
-- ============================================================================
CREATE TABLE IF NOT EXISTS `audit_logs` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `user_id` INT NULL,
  `action` VARCHAR(100) NOT NULL,
  `entity` VARCHAR(100) NOT NULL,
  `entity_id` INT NULL,
  `old_values` JSON NULL,
  `new_values` JSON NULL,
  `reason` VARCHAR(255) NULL,
  `ip_address` VARCHAR(45) NULL,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE SET NULL,
  INDEX `idx_audit_action` (`action`),
  INDEX `idx_audit_entity` (`entity`, `entity_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- 20. ATTENDANCE SETTINGS TABLE
-- ============================================================================
CREATE TABLE IF NOT EXISTS `attendance_settings` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `setting_key` VARCHAR(100) NOT NULL UNIQUE,
  `setting_value` VARCHAR(255) NOT NULL,
  `description` VARCHAR(255) NULL,
  `updated_by` INT NULL,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (`updated_by`) REFERENCES `users`(`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- FOUNDATIONAL SEED DATA
-- Idempotent (INSERT IGNORE) - Populates system dropdowns, menus, and admin
-- ============================================================================

-- 1. Base Users (Default logins: Admin@123, Faculty@123, Student@123)
INSERT IGNORE INTO `users` (`id`, `email`, `password_hash`, `role`, `is_active`) VALUES
(1, 'admin@college.edu', '$2b$10$kMs68bYptdhjfCpOeOHM6e6KeRj2mhFpk8eRJW0WL/Njtopv/08iq', 'admin', 1),
(2, 'faculty@college.edu', '$2b$10$85jTc6csFfo6irSXAFnMYO8pOSzBMLfGQusUGXBYgxlfTaiijR./C', 'faculty', 1),
(3, 'faculty2@college.edu', '$2b$10$85jTc6csFfo6irSXAFnMYO8pOSzBMLfGQusUGXBYgxlfTaiijR./C', 'faculty', 1),
(4, 'student@college.edu', '$2b$10$ufx2x7d7qamQUw.j0agWXO0g5WtEmf9H/gtjHva6ZFFmc.8PDFMRy', 'student', 1),
(5, 'student2@college.edu', '$2b$10$ufx2x7d7qamQUw.j0agWXO0g5WtEmf9H/gtjHva6ZFFmc.8PDFMRy', 'student', 1),
(6, 'student3@college.edu', '$2b$10$ufx2x7d7qamQUw.j0agWXO0g5WtEmf9H/gtjHva6ZFFmc.8PDFMRy', 'student', 1),
(7, 'student4@college.edu', '$2b$10$ufx2x7d7qamQUw.j0agWXO0g5WtEmf9H/gtjHva6ZFFmc.8PDFMRy', 'student', 1);

-- 2. Departments
INSERT IGNORE INTO `departments` (`id`, `code`, `name`, `description`) VALUES
(1, 'CSE', 'Computer Science & Engineering', 'Department of Computer Science and Software Engineering'),
(2, 'ECE', 'Electronics & Communication Engineering', 'Department of Electronics and Hardware Engineering'),
(3, 'MECH', 'Mechanical Engineering', 'Department of Mechanical and Industrial Engineering'),
(4, 'CIVIL', 'Civil Engineering', 'Department of Civil and Infrastructure Engineering');

-- 3. Courses
INSERT IGNORE INTO `courses` (`id`, `department_id`, `code`, `name`, `duration_years`) VALUES
(1, 1, 'BTECH-CSE', 'Bachelor of Technology in Computer Science', 4),
(2, 2, 'BTECH-ECE', 'Bachelor of Technology in Electronics', 4),
(3, 3, 'BTECH-MECH', 'Bachelor of Technology in Mechanical Engineering', 4),
(4, 1, 'MCA', 'Master of Computer Applications', 2);

-- 4. Academic Years
INSERT IGNORE INTO `academic_years` (`id`, `name`, `start_date`, `end_date`, `is_current`) VALUES
(1, '2026-2027', '2026-07-01', '2027-06-30', 1),
(2, '2025-2026', '2025-07-01', '2026-06-30', 0);

-- 5. Semesters
INSERT IGNORE INTO `semesters` (`id`, `course_id`, `academic_year_id`, `semester_number`, `term`, `start_date`, `end_date`, `is_active`) VALUES
(1, 1, 1, 5, 'ODD', '2026-07-15', '2026-12-20', 1),
(2, 1, 1, 6, 'EVEN', '2027-01-10', '2027-05-30', 0),
(3, 1, 1, 3, 'ODD', '2026-07-15', '2026-12-20', 1),
(4, 2, 1, 5, 'ODD', '2026-07-15', '2026-12-20', 1);

-- 6. Sections
INSERT IGNORE INTO `sections` (`id`, `semester_id`, `name`, `capacity`) VALUES
(1, 1, 'Section A', 60),
(2, 1, 'Section B', 60),
(3, 3, 'Section A', 60);

-- 7. Faculty Profiles
INSERT IGNORE INTO `faculty` (`id`, `user_id`, `employee_id`, `first_name`, `last_name`, `designation`, `department_id`, `phone`, `qualification`) VALUES
(1, 2, 'EMP-CSE-001', 'Dr. Ramesh', 'Sharma', 'Associate Professor', 1, '9876543210', 'Ph.D. in Computer Science'),
(2, 3, 'EMP-CSE-002', 'Prof. Sunita', 'Verma', 'Assistant Professor', 1, '9876543211', 'M.Tech in Software Engineering');

-- 8. Student Profiles
INSERT IGNORE INTO `students` (`id`, `user_id`, `admission_number`, `roll_number`, `first_name`, `last_name`, `date_of_birth`, `gender`, `phone`, `department_id`, `current_course_id`, `current_semester_id`, `current_section_id`) VALUES
(1, 4, 'ADM2024001', 'CS24001', 'Aarav', 'Patel', '2004-03-15', 'MALE', '9812345670', 1, 1, 1, 1),
(2, 5, 'ADM2024002', 'CS24002', 'Ananya', 'Iyer', '2004-07-22', 'FEMALE', '9812345671', 1, 1, 1, 1),
(3, 6, 'ADM2024003', 'CS24003', 'Rohan', 'Gupta', '2003-11-05', 'MALE', '9812345672', 1, 1, 1, 1),
(4, 7, 'ADM2024004', 'CS24004', 'Sneha', 'Reddy', '2004-01-18', 'FEMALE', '9812345673', 1, 1, 1, 2);

-- 9. Subjects
INSERT IGNORE INTO `subjects` (`id`, `department_id`, `course_id`, `semester_number`, `code`, `name`, `type`, `credits`) VALUES
(1, 1, 1, 5, 'CS501', 'Database Management Systems', 'THEORY', 4),
(2, 1, 1, 5, 'CS502', 'Operating Systems', 'THEORY', 4),
(3, 1, 1, 5, 'CS503', 'Computer Networks', 'THEORY', 3),
(4, 1, 1, 5, 'CS504', 'Web Development Lab', 'PRACTICAL', 2),
(5, 1, 1, 3, 'CS301', 'Data Structures & Algorithms', 'THEORY', 4);

-- 10. Enrollments
INSERT IGNORE INTO `enrollments` (`id`, `student_id`, `subject_id`, `semester_id`, `section_id`, `status`) VALUES
(1, 1, 1, 1, 1, 'ACTIVE'),
(2, 1, 2, 1, 1, 'ACTIVE'),
(3, 1, 3, 1, 1, 'ACTIVE'),
(4, 1, 4, 1, 1, 'ACTIVE'),
(5, 2, 1, 1, 1, 'ACTIVE'),
(6, 2, 2, 1, 1, 'ACTIVE'),
(7, 3, 1, 1, 1, 'ACTIVE'),
(8, 4, 1, 1, 2, 'ACTIVE');

-- 11. Faculty Assignments
INSERT IGNORE INTO `faculty_assignments` (`id`, `faculty_id`, `subject_id`, `section_id`, `academic_year_id`, `semester_id`) VALUES
(1, 1, 1, 1, 1, 1),
(2, 1, 2, 1, 1, 1),
(3, 2, 3, 1, 1, 1),
(4, 2, 4, 1, 1, 1),
(5, 1, 1, 2, 1, 1);

-- 12. Classrooms
INSERT IGNORE INTO `classrooms` (`id`, `room_number`, `building`, `capacity`, `type`) VALUES
(1, 'LH-101', 'Main Academic Block', 70, 'LECTURE_HALL'),
(2, 'LH-102', 'Main Academic Block', 70, 'LECTURE_HALL'),
(3, 'LAB-201', 'Science & Computing Block', 45, 'LABORATORY'),
(4, 'CS-LAB', 'Technology Tower', 60, 'COMPUTER_LAB');

-- 13. Timetable (Populates Today's Schedule and Class Sessions Dropdown)
INSERT IGNORE INTO `timetable` (`id`, `subject_id`, `section_id`, `faculty_id`, `classroom_id`, `day_of_week`, `start_time`, `end_time`) VALUES
(1, 1, 1, 1, 1, 'MONDAY', '09:00:00', '10:00:00'),
(2, 4, 1, 1, 3, 'MONDAY', '11:15:00', '12:15:00'),
(3, 1, 1, 1, 1, 'TUESDAY', '09:00:00', '10:00:00'),
(4, 3, 1, 2, 1, 'TUESDAY', '10:00:00', '11:00:00'),
(5, 4, 1, 1, 3, 'WEDNESDAY', '09:00:00', '10:00:00'),
(6, 1, 1, 1, 1, 'THURSDAY', '09:00:00', '10:00:00'),
(7, 4, 1, 1, 3, 'FRIDAY', '09:00:00', '10:00:00');

-- 14. System Settings (Matches backend controller keys)
INSERT IGNORE INTO `attendance_settings` (`id`, `setting_key`, `setting_value`, `description`, `updated_by`) VALUES
(1, 'minimum_attendance_percentage', '75', 'Threshold percentage required for examination eligibility', 1),
(2, 'excused_counts_as_attended', '0', 'Whether EXCUSED status counts towards attended classes (1=Yes, 0=No)', 1),
(3, 'late_counts_as_attended', '1', 'Whether LATE status counts towards attended classes (1=Yes, 0=No)', 1),
(4, 'qr_token_validity_seconds', '45', 'Lifetime of each dynamic QR attendance token in seconds', 1);

-- 15. Initial Audit Log
INSERT IGNORE INTO `audit_logs` (`id`, `user_id`, `action`, `entity`, `entity_id`, `reason`, `ip_address`) VALUES
(1, 1, 'SYSTEM_INIT', 'system', 1, 'Master dropdown and foundational data seeded', '127.0.0.1');

-- Re-enable foreign key checks
SET FOREIGN_KEY_CHECKS = 1;

-- ============================================================================
-- Verification query: Summarize created tables
-- ============================================================================
SELECT 'attendance_db successfully initialized' AS status, COUNT(*) AS table_count 
FROM information_schema.tables 
WHERE table_schema = 'attendance_db';

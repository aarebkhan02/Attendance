const { z } = require('zod');
const { query, withTransaction } = require('../config/db');
const { hashPassword } = require('../utils/hash');
const { logAudit } = require('../utils/audit');
const { calculateAttendanceStats } = require('../utils/attendanceCalculator');
const { formatSectionName } = require('../utils/sectionUtils');

const studentSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6).optional(),
  admissionNumber: z.string().min(1),
  rollNumber: z.string().min(1),
  firstName: z.string().min(1),
  lastName: z.string().min(1),
  dateOfBirth: z.string().optional(),
  gender: z.enum(['MALE', 'FEMALE', 'OTHER']).optional(),
  phone: z.string().optional(),
  departmentId: z.coerce.number().positive(),
  courseId: z.coerce.number().positive(),
  semesterId: z.coerce.number().positive(),
  sectionId: z.coerce.number().positive()
});

const parsePagination = (rawPage, rawLimit) => {
  const pageNum = Number(rawPage);
  const limitNum = Number(rawLimit);

  const safePage = Number.isInteger(pageNum) && pageNum >= 1 ? pageNum : 1;
  const safeLimit = Number.isInteger(limitNum) && limitNum >= 1 ? Math.min(limitNum, 100) : 20;
  const offset = (safePage - 1) * safeLimit;

  return { safePage, safeLimit, offset };
};

const getStudents = async (req, res, next) => {
  try {
    const {
      search = '',
      departmentId,
      courseId,
      semesterId,
      sectionId,
      page,
      limit
    } = req.query;

    const { safePage, safeLimit, offset } = parsePagination(page, limit);
    const params = [];
    let whereConditions = ['u.is_active = 1'];

    if (search) {
      whereConditions.push('(s.first_name LIKE ? OR s.last_name LIKE ? OR s.roll_number LIKE ? OR s.admission_number LIKE ?)');
      const s = `%${search}%`;
      params.push(s, s, s, s);
    }

    if (departmentId) {
      whereConditions.push('s.department_id = ?');
      params.push(departmentId);
    }
    if (courseId) {
      whereConditions.push('s.current_course_id = ?');
      params.push(courseId);
    }
    if (semesterId) {
      whereConditions.push('s.current_semester_id = ?');
      params.push(semesterId);
    }
    if (sectionId) {
      whereConditions.push('s.current_section_id = ?');
      params.push(sectionId);
    }

    const whereClause = whereConditions.length ? `WHERE ${whereConditions.join(' AND ')}` : '';

    // Count total
    const countSql = `
      SELECT COUNT(*) as total 
      FROM students s
      JOIN users u ON s.user_id = u.id
      ${whereClause}
    `;
    const [countResult] = await query(countSql, params);
    const total = countResult?.total || 0;

    // Fetch records
    const sql = `
      SELECT s.id, s.admission_number, s.roll_number, s.first_name, s.last_name,
             s.date_of_birth, s.gender, s.phone, s.created_at,
             u.id as user_id, u.email, u.is_active,
             d.name as department_name, d.code as department_code,
             c.name as course_name, c.code as course_code,
             sem.semester_number,
             sec.name as section_name
      FROM students s
      JOIN users u ON s.user_id = u.id
      LEFT JOIN departments d ON s.department_id = d.id
      LEFT JOIN courses c ON s.current_course_id = c.id
      LEFT JOIN semesters sem ON s.current_semester_id = sem.id
      LEFT JOIN sections sec ON s.current_section_id = sec.id
      ${whereClause}
      ORDER BY s.roll_number ASC
      LIMIT ${safeLimit} OFFSET ${offset}
    `;

    const records = await query(sql, params);
    const formattedRecords = records.map((r) => ({
      ...r,
      section_name: formatSectionName(r.section_name)
    }));

    res.json({
      success: true,
      data: formattedRecords,
      pagination: {
        total,
        page: safePage,
        limit: safeLimit,
        totalPages: Math.ceil(total / safeLimit)
      }
    });
  } catch (err) {
    next(err);
  }
};

const getStudentById = async (req, res, next) => {
  try {
    const { id } = req.params;

    const sql = `
      SELECT s.*, u.email, u.is_active,
             d.name as department_name,
             c.name as course_name,
             sem.semester_number,
             sec.name as section_name
      FROM students s
      JOIN users u ON s.user_id = u.id
      LEFT JOIN departments d ON s.department_id = d.id
      LEFT JOIN courses c ON s.current_course_id = c.id
      LEFT JOIN semesters sem ON s.current_semester_id = sem.id
      LEFT JOIN sections sec ON s.current_section_id = sec.id
      WHERE s.id = ?
    `;
    const students = await query(sql, [id]);
    if (students.length === 0) {
      return res.status(404).json({ success: false, message: 'Student not found' });
    }

    res.json({
      success: true,
      data: {
        ...students[0],
        section_name: formatSectionName(students[0].section_name)
      }
    });
  } catch (err) {
    next(err);
  }
};

const createStudent = async (req, res, next) => {
  try {
    const data = req.body;
    const defaultPassword = data.password || 'Student@123';
    const pwdHash = await hashPassword(defaultPassword);

    const result = await withTransaction(async (conn) => {
      // 1. Create User
      const [userRes] = await conn.execute(
        'INSERT INTO users (email, password_hash, role) VALUES (?, ?, ?)',
        [data.email, pwdHash, 'student']
      );
      const userId = userRes.insertId;

      // 2. Create Student Profile
      const [studentRes] = await conn.execute(
        `INSERT INTO students 
         (user_id, admission_number, roll_number, first_name, last_name, date_of_birth, gender, phone, department_id, current_course_id, current_semester_id, current_section_id)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          userId,
          data.admissionNumber,
          data.rollNumber,
          data.firstName,
          data.lastName,
          data.dateOfBirth || null,
          data.gender || 'OTHER',
          data.phone || null,
          data.departmentId,
          data.courseId,
          data.semesterId,
          data.sectionId
        ]
      );

      // 3. Auto-enroll in all active subjects for this semester
      const [subjects] = await conn.execute(
        'SELECT id FROM subjects WHERE course_id = ? AND semester_number = (SELECT semester_number FROM semesters WHERE id = ?)',
        [data.courseId, data.semesterId]
      );

      for (const sub of subjects) {
        await conn.execute(
          `INSERT INTO enrollments (student_id, subject_id, semester_id, section_id, status)
           VALUES (?, ?, ?, ?, 'ACTIVE')
           ON DUPLICATE KEY UPDATE status = 'ACTIVE'`,
          [studentRes.insertId, sub.id, data.semesterId, data.sectionId]
        );
      }

      return { studentId: studentRes.insertId, userId };
    });

    await logAudit({
      userId: req.user?.id,
      action: 'CREATE_STUDENT',
      entity: 'students',
      entityId: result.studentId,
      newValues: { rollNumber: data.rollNumber, email: data.email },
      ipAddress: req.ip
    });

    res.status(201).json({
      success: true,
      message: 'Student created and enrolled successfully',
      data: result
    });
  } catch (err) {
    next(err);
  }
};

const updateStudent = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { firstName, lastName, phone, gender, dateOfBirth, departmentId, courseId, semesterId, sectionId } = req.body;

    const [existing] = await query('SELECT * FROM students WHERE id = ?', [id]);
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Student not found' });
    }

    await query(
      `UPDATE students 
       SET first_name = COALESCE(?, first_name),
           last_name = COALESCE(?, last_name),
           phone = COALESCE(?, phone),
           gender = COALESCE(?, gender),
           date_of_birth = COALESCE(?, date_of_birth),
           department_id = COALESCE(?, department_id),
           current_course_id = COALESCE(?, current_course_id),
           current_semester_id = COALESCE(?, current_semester_id),
           current_section_id = COALESCE(?, current_section_id)
       WHERE id = ?`,
      [firstName, lastName, phone, gender, dateOfBirth, departmentId, courseId, semesterId, sectionId, id]
    );

    await logAudit({
      userId: req.user?.id,
      action: 'UPDATE_STUDENT',
      entity: 'students',
      entityId: id,
      oldValues: existing,
      newValues: req.body,
      ipAddress: req.ip
    });

    res.json({ success: true, message: 'Student profile updated successfully' });
  } catch (err) {
    next(err);
  }
};

const deleteStudent = async (req, res) => {
  try {
    const rawId = String(req.params.id ?? '').trim();
    if (!/^\d+$/.test(rawId)) {
      return res.status(400).json({ success: false, message: 'Invalid student ID' });
    }
    const studentId = Number(rawId);
    if (!Number.isSafeInteger(studentId) || studentId < 1) {
      return res.status(400).json({ success: false, message: 'Invalid student ID' });
    }

    const result = await withTransaction(async (conn) => {
      const [studentRows] = await conn.execute(
        `SELECT s.id, s.user_id, s.first_name, s.last_name, s.roll_number, s.admission_number,
                u.role AS user_role
         FROM students s
         LEFT JOIN users u ON s.user_id = u.id
         WHERE s.id = ?
         FOR UPDATE`,
        [studentId]
      );

      const student = studentRows[0];
      if (!student) {
        const notFoundErr = new Error('Student not found');
        notFoundErr.statusCode = 404;
        throw notFoundErr;
      }

      // Delete dependent student records in dependency-safe order before removing the student row
      const [attendanceRes] = await conn.execute(
        'DELETE FROM attendance_records WHERE student_id = ?',
        [studentId]
      );
      const [enrollmentsRes] = await conn.execute(
        'DELETE FROM enrollments WHERE student_id = ?',
        [studentId]
      );
      const [leaveRes] = await conn.execute(
        'DELETE FROM leave_requests WHERE student_id = ?',
        [studentId]
      );
      await conn.execute('DELETE FROM students WHERE id = ?', [studentId]);

      // Delete the linked login account only if it is exclusively a student account with no other references
      let userDeleted = false;
      let notificationsDeleted = 0;

      if (student.user_id && student.user_role === 'student') {
        const [[otherStudents]] = await conn.execute(
          'SELECT COUNT(*) AS cnt FROM students WHERE user_id = ?',
          [student.user_id]
        );
        const [[facultyRefs]] = await conn.execute(
          'SELECT COUNT(*) AS cnt FROM faculty WHERE user_id = ?',
          [student.user_id]
        );
        const [[updatedAttendanceRefs]] = await conn.execute(
          'SELECT COUNT(*) AS cnt FROM attendance_records WHERE updated_by = ?',
          [student.user_id]
        );
        const [[reviewedLeaveRefs]] = await conn.execute(
          'SELECT COUNT(*) AS cnt FROM leave_requests WHERE reviewed_by = ?',
          [student.user_id]
        );
        const [[settingsRefs]] = await conn.execute(
          'SELECT COUNT(*) AS cnt FROM attendance_settings WHERE updated_by = ?',
          [student.user_id]
        );

        const hasOtherReferences =
          Number(otherStudents?.cnt || 0) > 0 ||
          Number(facultyRefs?.cnt || 0) > 0 ||
          Number(updatedAttendanceRefs?.cnt || 0) > 0 ||
          Number(reviewedLeaveRefs?.cnt || 0) > 0 ||
          Number(settingsRefs?.cnt || 0) > 0;

        if (!hasOtherReferences) {
          const [notifRes] = await conn.execute(
            'DELETE FROM notifications WHERE user_id = ?',
            [student.user_id]
          );
          notificationsDeleted = notifRes?.affectedRows || 0;

          await conn.execute(
            'UPDATE audit_logs SET user_id = NULL WHERE user_id = ?',
            [student.user_id]
          );

          const [userRes] = await conn.execute(
            "DELETE FROM users WHERE id = ? AND role = 'student'",
            [student.user_id]
          );
          userDeleted = (userRes?.affectedRows || 0) > 0;
        }
      }

      return {
        student,
        userDeleted,
        deletedDependencies: {
          attendance_records: attendanceRes?.affectedRows || 0,
          enrollments: enrollmentsRes?.affectedRows || 0,
          leave_requests: leaveRes?.affectedRows || 0,
          notifications: notificationsDeleted
        }
      };
    });

    await logAudit({
      userId: req.user?.id,
      action: 'PERMANENT_DELETE_STUDENT',
      entity: 'students',
      entityId: studentId,
      oldValues: {
        id: result.student.id,
        user_id: result.student.user_id,
        roll_number: result.student.roll_number,
        admission_number: result.student.admission_number,
        name: `${result.student.first_name} ${result.student.last_name}`.trim()
      },
      newValues: {
        userDeleted: result.userDeleted,
        deletedDependencies: result.deletedDependencies
      },
      ipAddress: req.ip
    });

    return res.json({
      success: true,
      message: 'Student permanently deleted successfully',
      data: {
        studentId,
        userDeleted: result.userDeleted,
        deletedDependencies: result.deletedDependencies
      }
    });
  } catch (err) {
    if (err?.statusCode === 400 || err?.statusCode === 404) {
      return res.status(err.statusCode).json({ success: false, message: err.message });
    }
    console.error('Error permanently deleting student:', err);
    return res.status(500).json({
      success: false,
      message: 'Failed to permanently delete student. No changes were saved.'
    });
  }
};

const importStudents = async (req, res, next) => {
  try {
    const { students } = req.body; // Array of student objects
    if (!Array.isArray(students) || students.length === 0) {
      return res.status(400).json({ success: false, message: 'An array of students is required' });
    }

    let successCount = 0;
    const errors = [];
    const defaultPassword = await hashPassword('Student@123');

    for (let i = 0; i < students.length; i++) {
      const s = students[i];
      try {
        await withTransaction(async (conn) => {
          const [uRes] = await conn.execute(
            'INSERT INTO users (email, password_hash, role) VALUES (?, ?, ?)',
            [s.email, defaultPassword, 'student']
          );
          const [sRes] = await conn.execute(
            `INSERT INTO students 
             (user_id, admission_number, roll_number, first_name, last_name, department_id, current_course_id, current_semester_id, current_section_id)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [uRes.insertId, s.admissionNumber, s.rollNumber, s.firstName, s.lastName, s.departmentId, s.courseId, s.semesterId, s.sectionId]
          );

          // Auto-enroll
          const [subjects] = await conn.execute(
            'SELECT id FROM subjects WHERE course_id = ? AND semester_number = (SELECT semester_number FROM semesters WHERE id = ?)',
            [s.courseId, s.semesterId]
          );
          for (const sub of subjects) {
            await conn.execute(
              `INSERT INTO enrollments (student_id, subject_id, semester_id, section_id, status)
               VALUES (?, ?, ?, ?, 'ACTIVE')
               ON DUPLICATE KEY UPDATE status = 'ACTIVE'`,
              [sRes.insertId, sub.id, s.semesterId, s.sectionId]
            );
          }
        });
        successCount++;
      } catch (err) {
        errors.push({ row: i + 1, rollNumber: s.rollNumber, error: err.message });
      }
    }

    res.json({
      success: true,
      message: `Imported ${successCount} out of ${students.length} students`,
      successCount,
      failedCount: errors.length,
      errors
    });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  studentSchema,
  getStudents,
  getStudentById,
  createStudent,
  updateStudent,
  deleteStudent,
  importStudents
};

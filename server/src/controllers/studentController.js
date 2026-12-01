const { z } = require('zod');
const { query, withTransaction } = require('../config/db');
const { hashPassword } = require('../utils/hash');
const { logAudit } = require('../utils/audit');
const { calculateAttendanceStats } = require('../utils/attendanceCalculator');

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

    res.json({
      success: true,
      data: records,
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

    res.json({ success: true, data: students[0] });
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

const deleteStudent = async (req, res, next) => {
  try {
    const { id } = req.params;
    const [student] = await query('SELECT user_id FROM students WHERE id = ?', [id]);
    if (!student) {
      return res.status(404).json({ success: false, message: 'Student not found' });
    }

    // Soft delete: deactivate user
    await query('UPDATE users SET is_active = 0 WHERE id = ?', [student.user_id]);

    await logAudit({
      userId: req.user?.id,
      action: 'DEACTIVATE_STUDENT',
      entity: 'students',
      entityId: id,
      ipAddress: req.ip
    });

    res.json({ success: true, message: 'Student deactivated successfully' });
  } catch (err) {
    next(err);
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

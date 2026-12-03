const { z } = require('zod');
const { query, withTransaction } = require('../config/db');
const { comparePassword, hashPassword } = require('../utils/hash');
const { signToken, getCookieOptions } = require('../utils/jwt');
const { logAudit } = require('../utils/audit');
const { dedupeAndNormalizeSections } = require('../utils/sectionUtils');

const loginSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(1, 'Password is required')
});

const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, 'Current password is required'),
  newPassword: z.string().min(6, 'New password must be at least 6 characters')
});

const studentRegisterSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
  admissionNumber: z.string().min(1, 'Admission number is required'),
  rollNumber: z.string().min(1, 'Roll number is required'),
  firstName: z.string().min(1, 'First name is required'),
  lastName: z.string().min(1, 'Last name is required'),
  departmentId: z.coerce.number().positive('Department selection is required'),
  courseId: z.coerce.number().positive('Course selection is required'),
  semesterId: z.coerce.number().positive('Semester selection is required'),
  sectionId: z.coerce.number().positive('Section selection is required'),
  gender: z.enum(['MALE', 'FEMALE', 'OTHER']).optional(),
  phone: z.string().optional(),
  dateOfBirth: z.string().optional()
});

const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    const users = await query(
      'SELECT id, email, password_hash, role, is_active FROM users WHERE email = ?',
      [email]
    );

    if (users.length === 0) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password.'
      });
    }

    const user = users[0];

    if (!user.is_active) {
      return res.status(403).json({
        success: false,
        message: 'Your account has been deactivated. Please contact the administrator.'
      });
    }

    const isMatch = await comparePassword(password, user.password_hash);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password.'
      });
    }

    // Role-specific profile details
    let profile = null;
    if (user.role === 'student') {
      const students = await query(
        `SELECT s.id as student_id, s.admission_number, s.roll_number, s.first_name, s.last_name,
                s.department_id, s.current_course_id, s.current_semester_id, s.current_section_id,
                d.name as department_name, c.name as course_name, sec.name as section_name
         FROM students s
         LEFT JOIN departments d ON s.department_id = d.id
         LEFT JOIN courses c ON s.current_course_id = c.id
         LEFT JOIN sections sec ON s.current_section_id = sec.id
         WHERE s.user_id = ?`,
        [user.id]
      );
      profile = students[0] || null;
    } else if (user.role === 'faculty') {
      const faculty = await query(
        `SELECT f.id as faculty_id, f.employee_id, f.first_name, f.last_name,
                f.designation, f.department_id, d.name as department_name
         FROM faculty f
         LEFT JOIN departments d ON f.department_id = d.id
         WHERE f.user_id = ?`,
        [user.id]
      );
      profile = faculty[0] || null;
    }

    const token = signToken({
      id: user.id,
      email: user.email,
      role: user.role
    });

    res.cookie('token', token, getCookieOptions());

    await logAudit({
      userId: user.id,
      action: 'LOGIN',
      entity: 'users',
      entityId: user.id,
      ipAddress: req.ip || req.connection.remoteAddress
    });

    res.json({
      success: true,
      message: 'Login successful',
      token, // Also return token in response body for flexible client storage
      user: {
        id: user.id,
        email: user.email,
        role: user.role,
        profile
      }
    });
  } catch (err) {
    next(err);
  }
};

const logout = async (req, res) => {
  res.clearCookie('token', getCookieOptions());
  res.json({
    success: true,
    message: 'Logged out successfully'
  });
};

const getMe = async (req, res, next) => {
  try {
    const user = req.user;
    res.json({
      success: true,
      user: {
        id: user.id,
        email: user.email,
        role: user.role,
        profile: user.student || user.faculty || null
      }
    });
  } catch (err) {
    next(err);
  }
};

const changePassword = async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body;
    const userId = req.user.id;

    const [user] = await query('SELECT password_hash FROM users WHERE id = ?', [userId]);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User account not found.'
      });
    }

    const isMatch = await comparePassword(currentPassword, user.password_hash);

    if (!isMatch) {
      return res.status(400).json({
        success: false,
        message: 'Current password is incorrect.'
      });
    }

    const newHash = await hashPassword(newPassword);
    await query('UPDATE users SET password_hash = ? WHERE id = ?', [newHash, userId]);

    await logAudit({
      userId,
      action: 'CHANGE_PASSWORD',
      entity: 'users',
      entityId: userId,
      ipAddress: req.ip
    });

    res.json({
      success: true,
      message: 'Password updated successfully'
    });
  } catch (err) {
    next(err);
  }
};

const getRegistrationOptions = async (req, res, next) => {
  try {
    const departments = await query('SELECT id, code, name FROM departments ORDER BY name ASC');
    const courses = await query('SELECT id, department_id, code, name, duration_years FROM courses ORDER BY name ASC');
    const semesters = await query(`
      SELECT sem.id, sem.course_id, sem.semester_number, sem.term, sem.is_active,
             ay.name as academic_year
      FROM semesters sem
      JOIN academic_years ay ON sem.academic_year_id = ay.id
      WHERE sem.is_active = 1
      ORDER BY sem.course_id, sem.semester_number ASC
    `);
    const sections = await query(`
      SELECT s.id, s.semester_id, s.name, s.capacity,
             (SELECT COUNT(*) FROM students st WHERE st.current_section_id = s.id) AS student_count
      FROM sections s
      ORDER BY s.name ASC
    `);

    res.json({
      success: true,
      data: {
        departments,
        courses,
        semesters,
        sections: dedupeAndNormalizeSections(sections)
      }
    });
  } catch (err) {
    next(err);
  }
};

const registerStudent = async (req, res, next) => {
  try {
    const data = req.body;

    // 1. Check if email is already taken
    const existingUser = await query('SELECT id FROM users WHERE email = ?', [data.email]);
    if (existingUser.length > 0) {
      return res.status(409).json({
        success: false,
        message: 'An account with this email address already exists. Please sign in instead.'
      });
    }

    // 2. Check if rollNumber or admissionNumber is already registered
    const existingStudent = await query(
      'SELECT id, roll_number, admission_number FROM students WHERE roll_number = ? OR admission_number = ?',
      [data.rollNumber, data.admissionNumber]
    );
    if (existingStudent.length > 0) {
      const match = existingStudent[0];
      const field = match.roll_number === data.rollNumber ? 'roll number' : 'admission number';
      return res.status(409).json({
        success: false,
        message: `A student with this ${field} is already registered.`
      });
    }

    // 3. Hash password
    const pwdHash = await hashPassword(data.password);

    // 4. Atomic transaction: create user, profile, and auto-enroll
    const result = await withTransaction(async (conn) => {
      const [userRes] = await conn.execute(
        'INSERT INTO users (email, password_hash, role, is_active) VALUES (?, ?, "student", 1)',
        [data.email, pwdHash]
      );
      const userId = userRes.insertId;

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

      const studentId = studentRes.insertId;

      // Auto-enroll in semester subjects
      const [subjects] = await conn.execute(
        'SELECT id FROM subjects WHERE course_id = ? AND semester_number = (SELECT semester_number FROM semesters WHERE id = ?)',
        [data.courseId, data.semesterId]
      );

      for (const sub of subjects) {
        await conn.execute(
          `INSERT INTO enrollments (student_id, subject_id, semester_id, section_id, status)
           VALUES (?, ?, ?, ?, 'ACTIVE')
           ON DUPLICATE KEY UPDATE status = 'ACTIVE'`,
          [studentId, sub.id, data.semesterId, data.sectionId]
        );
      }

      return { userId, studentId };
    });

    // 5. Fetch full profile details
    const [profile] = await query(
      `SELECT s.id as student_id, s.admission_number, s.roll_number, s.first_name, s.last_name,
              s.department_id, s.current_course_id, s.current_semester_id, s.current_section_id,
              d.name as department_name, c.name as course_name, sec.name as section_name
       FROM students s
       LEFT JOIN departments d ON s.department_id = d.id
       LEFT JOIN courses c ON s.current_course_id = c.id
       LEFT JOIN sections sec ON s.current_section_id = sec.id
       WHERE s.id = ?`,
      [result.studentId]
    );

    // 6. Sign JWT token and set HTTP-only cookie for immediate login
    const token = signToken({
      id: result.userId,
      email: data.email,
      role: 'student'
    });

    res.cookie('token', token, getCookieOptions());

    await logAudit({
      userId: result.userId,
      action: 'STUDENT_SELF_REGISTER',
      entity: 'students',
      entityId: result.studentId,
      newValues: { rollNumber: data.rollNumber, email: data.email },
      ipAddress: req.ip || req.connection?.remoteAddress
    });

    res.status(201).json({
      success: true,
      message: 'Student account created and enrolled successfully!',
      token,
      user: {
        id: result.userId,
        email: data.email,
        role: 'student',
        profile
      }
    });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  loginSchema,
  changePasswordSchema,
  studentRegisterSchema,
  login,
  logout,
  getMe,
  changePassword,
  getRegistrationOptions,
  registerStudent
};

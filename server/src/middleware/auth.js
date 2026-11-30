const { verifyToken } = require('../utils/jwt');
const { query } = require('../config/db');

const authenticate = async (req, res, next) => {
  try {
    let token = req.cookies?.token;

    if (!token && req.headers.authorization && req.headers.authorization.startsWith('Bearer ')) {
      token = req.headers.authorization.split(' ')[1];
    }

    if (!token) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required. Please login.'
      });
    }

    let decoded;
    try {
      decoded = verifyToken(token);
    } catch (err) {
      return res.status(401).json({
        success: false,
        message: 'Invalid or expired session. Please login again.'
      });
    }

    // Fetch user from DB
    const users = await query(
      'SELECT id, email, role, is_active FROM users WHERE id = ?',
      [decoded.id]
    );

    if (users.length === 0 || !users[0].is_active) {
      return res.status(401).json({
        success: false,
        message: 'User account is deactivated or not found.'
      });
    }

    const user = users[0];

    // Load profile specific to role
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
      if (students.length > 0) {
        user.student = students[0];
        user.studentId = students[0].student_id;
      }
    } else if (user.role === 'faculty') {
      const faculty = await query(
        `SELECT f.id as faculty_id, f.employee_id, f.first_name, f.last_name,
                f.designation, f.department_id, d.name as department_name
         FROM faculty f
         LEFT JOIN departments d ON f.department_id = d.id
         WHERE f.user_id = ?`,
        [user.id]
      );
      if (faculty.length > 0) {
        user.faculty = faculty[0];
        user.facultyId = faculty[0].faculty_id;
      }
    }

    req.user = user;
    next();
  } catch (err) {
    next(err);
  }
};

module.exports = {
  authenticate
};

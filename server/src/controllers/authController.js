const { z } = require('zod');
const { query } = require('../config/db');
const { comparePassword, hashPassword } = require('../utils/hash');
const { signToken, getCookieOptions } = require('../utils/jwt');
const { logAudit } = require('../utils/audit');

const loginSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(1, 'Password is required')
});

const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, 'Current password is required'),
  newPassword: z.string().min(6, 'New password must be at least 6 characters')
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

module.exports = {
  loginSchema,
  changePasswordSchema,
  login,
  logout,
  getMe,
  changePassword
};

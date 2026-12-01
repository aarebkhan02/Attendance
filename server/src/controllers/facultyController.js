const { z } = require('zod');
const { query, withTransaction } = require('../config/db');
const { hashPassword } = require('../utils/hash');
const { logAudit } = require('../utils/audit');

const facultySchema = z.object({
  email: z.string().email(),
  password: z.string().min(6).optional(),
  employeeId: z.string().min(1),
  firstName: z.string().min(1),
  lastName: z.string().min(1),
  designation: z.string().default('Assistant Professor'),
  departmentId: z.coerce.number().positive(),
  phone: z.string().optional(),
  qualification: z.string().optional()
});

const getFaculty = async (req, res, next) => {
  try {
    const { departmentId, search } = req.query;
    const params = [];
    let whereConditions = ['u.is_active = 1'];

    if (departmentId) {
      whereConditions.push('f.department_id = ?');
      params.push(departmentId);
    }

    if (search) {
      whereConditions.push('(f.first_name LIKE ? OR f.last_name LIKE ? OR f.employee_id LIKE ?)');
      const s = `%${search}%`;
      params.push(s, s, s);
    }

    const whereClause = whereConditions.length ? `WHERE ${whereConditions.join(' AND ')}` : '';

    const sql = `
      SELECT f.id, f.employee_id, f.first_name, f.last_name, f.designation,
             f.phone, f.qualification, f.created_at,
             u.id as user_id, u.email, u.is_active,
             d.name as department_name, d.code as department_code,
             COUNT(DISTINCT fa.id) as total_assignments
      FROM faculty f
      JOIN users u ON f.user_id = u.id
      LEFT JOIN departments d ON f.department_id = d.id
      LEFT JOIN faculty_assignments fa ON f.id = fa.faculty_id
      ${whereClause}
      GROUP BY f.id, f.employee_id, f.first_name, f.last_name, f.designation, f.phone, f.qualification, f.created_at, u.id, u.email, u.is_active, d.name, d.code
      ORDER BY f.first_name ASC
    `;

    const records = await query(sql, params);
    res.json({ success: true, data: records });
  } catch (err) {
    next(err);
  }
};

const getFacultyById = async (req, res, next) => {
  try {
    const { id } = req.params;
    const sql = `
      SELECT f.*, u.email, u.is_active, d.name as department_name
      FROM faculty f
      JOIN users u ON f.user_id = u.id
      LEFT JOIN departments d ON f.department_id = d.id
      WHERE f.id = ?
    `;
    const faculty = await query(sql, [id]);
    if (faculty.length === 0) {
      return res.status(404).json({ success: false, message: 'Faculty not found' });
    }
    res.json({ success: true, data: faculty[0] });
  } catch (err) {
    next(err);
  }
};

const createFaculty = async (req, res, next) => {
  try {
    const data = req.body;
    const defaultPassword = data.password || 'Faculty@123';
    const pwdHash = await hashPassword(defaultPassword);

    const result = await withTransaction(async (conn) => {
      const [uRes] = await conn.execute(
        'INSERT INTO users (email, password_hash, role) VALUES (?, ?, ?)',
        [data.email, pwdHash, 'faculty']
      );
      const userId = uRes.insertId;

      const [fRes] = await conn.execute(
        `INSERT INTO faculty 
         (user_id, employee_id, first_name, last_name, designation, department_id, phone, qualification)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          userId,
          data.employeeId,
          data.firstName,
          data.lastName,
          data.designation || 'Assistant Professor',
          data.departmentId,
          data.phone || null,
          data.qualification || null
        ]
      );

      return { facultyId: fRes.insertId, userId };
    });

    await logAudit({
      userId: req.user?.id,
      action: 'CREATE_FACULTY',
      entity: 'faculty',
      entityId: result.facultyId,
      newValues: { employeeId: data.employeeId, email: data.email },
      ipAddress: req.ip
    });

    res.status(201).json({
      success: true,
      message: 'Faculty created successfully',
      data: result
    });
  } catch (err) {
    next(err);
  }
};

const updateFaculty = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { firstName, lastName, designation, departmentId, phone, qualification } = req.body;

    const [existing] = await query('SELECT * FROM faculty WHERE id = ?', [id]);
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Faculty not found' });
    }

    await query(
      `UPDATE faculty
       SET first_name = COALESCE(?, first_name),
           last_name = COALESCE(?, last_name),
           designation = COALESCE(?, designation),
           department_id = COALESCE(?, department_id),
           phone = COALESCE(?, phone),
           qualification = COALESCE(?, qualification)
       WHERE id = ?`,
      [firstName, lastName, designation, departmentId, phone, qualification, id]
    );

    await logAudit({
      userId: req.user?.id,
      action: 'UPDATE_FACULTY',
      entity: 'faculty',
      entityId: id,
      oldValues: existing,
      newValues: req.body,
      ipAddress: req.ip
    });

    res.json({ success: true, message: 'Faculty updated successfully' });
  } catch (err) {
    next(err);
  }
};

const getMyAssignments = async (req, res, next) => {
  try {
    const facultyId = req.user.facultyId;
    if (!facultyId) {
      return res.status(403).json({ success: false, message: 'Not authenticated as faculty profile' });
    }

    const sql = `
      SELECT fa.id as assignment_id, fa.faculty_id, fa.subject_id, fa.section_id,
             sub.name as subject_name, sub.code as subject_code, sub.type as subject_type,
             sec.name as section_name,
             sem.semester_number,
             c.name as course_name, c.code as course_code,
             ay.name as academic_year,
             (SELECT COUNT(*) FROM enrollments e WHERE e.subject_id = sub.id AND e.section_id = sec.id AND e.status = 'ACTIVE') as total_enrolled
      FROM faculty_assignments fa
      JOIN subjects sub ON fa.subject_id = sub.id
      JOIN sections sec ON fa.section_id = sec.id
      JOIN semesters sem ON fa.semester_id = sem.id
      JOIN courses c ON sub.course_id = c.id
      JOIN academic_years ay ON fa.academic_year_id = ay.id
      WHERE fa.faculty_id = ?
      ORDER BY sub.code ASC
    `;

    const assignments = await query(sql, [facultyId]);
    res.json({ success: true, data: assignments });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  facultySchema,
  getFaculty,
  getFacultyById,
  createFaculty,
  updateFaculty,
  getMyAssignments
};

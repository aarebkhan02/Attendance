const { query } = require('../config/db');
const { logAudit } = require('../utils/audit');
const { formatSectionName, dedupeAndNormalizeSections } = require('../utils/sectionUtils');

// Departments
const getDepartments = async (req, res, next) => {
  try {
    const rows = await query('SELECT * FROM departments ORDER BY code ASC');
    res.json({ success: true, data: rows });
  } catch (err) {
    next(err);
  }
};

const createDepartment = async (req, res, next) => {
  try {
    const { code, name, description } = req.body;
    const result = await query(
      'INSERT INTO departments (code, name, description) VALUES (?, ?, ?)',
      [code, name, description || null]
    );
    res.status(201).json({ success: true, data: { id: result.insertId, code, name } });
  } catch (err) {
    next(err);
  }
};

// Courses
const getCourses = async (req, res, next) => {
  try {
    const { departmentId } = req.query;
    let sql = `
      SELECT c.*, d.name as department_name, d.code as department_code
      FROM courses c
      JOIN departments d ON c.department_id = d.id
    `;
    const params = [];
    if (departmentId) {
      sql += ' WHERE c.department_id = ?';
      params.push(departmentId);
    }
    sql += ' ORDER BY c.code ASC';
    const rows = await query(sql, params);
    res.json({ success: true, data: rows });
  } catch (err) {
    next(err);
  }
};

const createCourse = async (req, res, next) => {
  try {
    const { departmentId, code, name, durationYears } = req.body;
    const result = await query(
      'INSERT INTO courses (department_id, code, name, duration_years) VALUES (?, ?, ?, ?)',
      [departmentId, code, name, durationYears || 4]
    );
    res.status(201).json({ success: true, data: { id: result.insertId, code, name } });
  } catch (err) {
    next(err);
  }
};

// Academic Years & Semesters
const getAcademicYears = async (req, res, next) => {
  try {
    const rows = await query('SELECT * FROM academic_years ORDER BY start_date DESC');
    res.json({ success: true, data: rows });
  } catch (err) {
    next(err);
  }
};

const createAcademicYear = async (req, res, next) => {
  try {
    const { name, startDate, endDate, isCurrent } = req.body;
    if (isCurrent) {
      await query('UPDATE academic_years SET is_current = 0');
    }
    const result = await query(
      'INSERT INTO academic_years (name, start_date, end_date, is_current) VALUES (?, ?, ?, ?)',
      [name, startDate, endDate, isCurrent ? 1 : 0]
    );
    res.status(201).json({ success: true, data: { id: result.insertId, name } });
  } catch (err) {
    next(err);
  }
};

const getSemesters = async (req, res, next) => {
  try {
    const { courseId, academicYearId } = req.query;
    let sql = `
      SELECT sem.*, c.name as course_name, c.code as course_code, ay.name as academic_year
      FROM semesters sem
      JOIN courses c ON sem.course_id = c.id
      JOIN academic_years ay ON sem.academic_year_id = ay.id
    `;
    const conditions = [];
    const params = [];
    if (courseId) {
      conditions.push('sem.course_id = ?');
      params.push(courseId);
    }
    if (academicYearId) {
      conditions.push('sem.academic_year_id = ?');
      params.push(academicYearId);
    }
    if (conditions.length) {
      sql += ` WHERE ${conditions.join(' AND ')}`;
    }
    sql += ' ORDER BY sem.semester_number ASC';
    const rows = await query(sql, params);
    res.json({ success: true, data: rows });
  } catch (err) {
    next(err);
  }
};

const createSemester = async (req, res, next) => {
  try {
    const { courseId, academicYearId, semesterNumber, term, startDate, endDate, isActive } = req.body;
    const result = await query(
      `INSERT INTO semesters (course_id, academic_year_id, semester_number, term, start_date, end_date, is_active)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [courseId, academicYearId, semesterNumber, term || 'ODD', startDate, endDate, isActive ? 1 : 0]
    );
    res.status(201).json({ success: true, data: { id: result.insertId } });
  } catch (err) {
    next(err);
  }
};

// Sections
const getSections = async (req, res, next) => {
  try {
    const { semesterId } = req.query;
    let sql = `
      SELECT s.*, sem.semester_number, c.name as course_name, c.code as course_code,
             (SELECT COUNT(*) FROM students st WHERE st.current_section_id = s.id) AS student_count
      FROM sections s
      JOIN semesters sem ON s.semester_id = sem.id
      JOIN courses c ON sem.course_id = c.id
    `;
    const params = [];
    if (semesterId) {
      sql += ' WHERE s.semester_id = ?';
      params.push(semesterId);
    }
    sql += ' ORDER BY s.name ASC';
    const rows = await query(sql, params);
    res.json({ success: true, data: dedupeAndNormalizeSections(rows) });
  } catch (err) {
    next(err);
  }
};

const createSection = async (req, res, next) => {
  try {
    const { semesterId, name, capacity } = req.body;
    const normalizedName = formatSectionName(name);
    if (!normalizedName) {
      return res.status(400).json({ success: false, message: 'Section name is required' });
    }

    const existing = await query('SELECT id, name FROM sections WHERE semester_id = ?', [semesterId]);
    if (existing.some((s) => formatSectionName(s.name).toLowerCase() === normalizedName.toLowerCase())) {
      return res.status(409).json({
        success: false,
        message: `Section "${normalizedName}" already exists for this semester.`
      });
    }

    const result = await query(
      'INSERT INTO sections (semester_id, name, capacity) VALUES (?, ?, ?)',
      [semesterId, normalizedName, capacity || 60]
    );
    res.status(201).json({ success: true, data: { id: result.insertId, name: normalizedName } });
  } catch (err) {
    next(err);
  }
};

// Subjects
const getSubjects = async (req, res, next) => {
  try {
    const { departmentId, courseId, semesterNumber } = req.query;
    let sql = `
      SELECT sub.*, d.name as department_name, c.name as course_name
      FROM subjects sub
      JOIN departments d ON sub.department_id = d.id
      JOIN courses c ON sub.course_id = c.id
    `;
    const conditions = [];
    const params = [];
    if (departmentId) {
      conditions.push('sub.department_id = ?');
      params.push(departmentId);
    }
    if (courseId) {
      conditions.push('sub.course_id = ?');
      params.push(courseId);
    }
    if (semesterNumber) {
      conditions.push('sub.semester_number = ?');
      params.push(semesterNumber);
    }
    if (conditions.length) {
      sql += ` WHERE ${conditions.join(' AND ')}`;
    }
    sql += ' ORDER BY sub.code ASC';
    const rows = await query(sql, params);
    res.json({ success: true, data: rows });
  } catch (err) {
    next(err);
  }
};

const createSubject = async (req, res, next) => {
  try {
    const { departmentId, courseId, semesterNumber, code, name, type, credits } = req.body;
    const result = await query(
      `INSERT INTO subjects (department_id, course_id, semester_number, code, name, type, credits)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [departmentId, courseId, semesterNumber, code, name, type || 'THEORY', credits || 3]
    );
    res.status(201).json({ success: true, data: { id: result.insertId, code, name } });
  } catch (err) {
    next(err);
  }
};

// Faculty Assignments
const getFacultyAssignments = async (req, res, next) => {
  try {
    const { facultyId, sectionId, subjectId } = req.query;
    let sql = `
      SELECT fa.*,
             f.first_name, f.last_name, f.employee_id,
             sub.name as subject_name, sub.code as subject_code,
             sec.name as section_name,
             sem.semester_number,
             ay.name as academic_year
      FROM faculty_assignments fa
      JOIN faculty f ON fa.faculty_id = f.id
      JOIN subjects sub ON fa.subject_id = sub.id
      JOIN sections sec ON fa.section_id = sec.id
      JOIN semesters sem ON fa.semester_id = sem.id
      JOIN academic_years ay ON fa.academic_year_id = ay.id
    `;
    const conditions = [];
    const params = [];
    if (facultyId) {
      conditions.push('fa.faculty_id = ?');
      params.push(facultyId);
    }
    if (sectionId) {
      conditions.push('fa.section_id = ?');
      params.push(sectionId);
    }
    if (subjectId) {
      conditions.push('fa.subject_id = ?');
      params.push(subjectId);
    }
    if (conditions.length) {
      sql += ` WHERE ${conditions.join(' AND ')}`;
    }
    const rows = await query(sql, params);
    const normalizedRows = rows.map((r) => ({
      ...r,
      section_name: formatSectionName(r.section_name)
    }));
    res.json({ success: true, data: normalizedRows });
  } catch (err) {
    next(err);
  }
};

const createFacultyAssignment = async (req, res, next) => {
  try {
    const { facultyId, subjectId, sectionId, academicYearId, semesterId } = req.body;
    const result = await query(
      `INSERT INTO faculty_assignments (faculty_id, subject_id, section_id, academic_year_id, semester_id)
       VALUES (?, ?, ?, ?, ?)`,
      [facultyId, subjectId, sectionId, academicYearId, semesterId]
    );
    res.status(201).json({ success: true, data: { id: result.insertId } });
  } catch (err) {
    next(err);
  }
};

// Classrooms
const getClassrooms = async (req, res, next) => {
  try {
    const rows = await query('SELECT * FROM classrooms ORDER BY room_number ASC');
    res.json({ success: true, data: rows });
  } catch (err) {
    next(err);
  }
};

const createClassroom = async (req, res, next) => {
  try {
    const { roomNumber, building, capacity, type } = req.body;
    const result = await query(
      'INSERT INTO classrooms (room_number, building, capacity, type) VALUES (?, ?, ?, ?)',
      [roomNumber, building, capacity || 60, type || 'LECTURE_HALL']
    );
    res.status(201).json({ success: true, data: { id: result.insertId, roomNumber } });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  getDepartments,
  createDepartment,
  getCourses,
  createCourse,
  getAcademicYears,
  createAcademicYear,
  getSemesters,
  createSemester,
  getSections,
  createSection,
  getSubjects,
  createSubject,
  getFacultyAssignments,
  createFacultyAssignment,
  getClassrooms,
  createClassroom
};

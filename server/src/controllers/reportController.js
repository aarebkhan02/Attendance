const ExcelJS = require('exceljs');
const { query } = require('../config/db');
const { calculateAttendanceStats } = require('../utils/attendanceCalculator');
const { formatSectionName } = require('../utils/sectionUtils');

const getAttendanceReport = async (req, res, next) => {
  try {
    const {
      startDate,
      endDate,
      departmentId,
      courseId,
      semesterId,
      sectionId,
      subjectId,
      status
    } = req.query;

    let sql = `
      SELECT ar.id, ar.status, ar.marked_mode, ar.remarks, ar.marked_at,
             cs.session_date, cs.start_time, cs.topic,
             s.roll_number, s.admission_number, s.first_name, s.last_name,
             sub.code as subject_code, sub.name as subject_name,
             sec.name as section_name,
             d.code as department_code,
             f.first_name as faculty_first_name, f.last_name as faculty_last_name
      FROM attendance_records ar
      JOIN class_sessions cs ON ar.session_id = cs.id
      JOIN students s ON ar.student_id = s.id
      JOIN subjects sub ON cs.subject_id = sub.id
      JOIN sections sec ON cs.section_id = sec.id
      JOIN departments d ON sub.department_id = d.id
      JOIN faculty f ON cs.faculty_id = f.id
    `;

    const conditions = [];
    const params = [];

    if (startDate) {
      conditions.push('cs.session_date >= ?');
      params.push(startDate);
    }
    if (endDate) {
      conditions.push('cs.session_date <= ?');
      params.push(endDate);
    }
    if (departmentId) {
      conditions.push('sub.department_id = ?');
      params.push(departmentId);
    }
    if (courseId) {
      conditions.push('sub.course_id = ?');
      params.push(courseId);
    }
    if (semesterId) {
      conditions.push('sec.semester_id = ?');
      params.push(semesterId);
    }
    if (sectionId) {
      conditions.push('cs.section_id = ?');
      params.push(sectionId);
    }
    if (subjectId) {
      conditions.push('cs.subject_id = ?');
      params.push(subjectId);
    }
    if (status) {
      conditions.push('ar.status = ?');
      params.push(status);
    }

    if (conditions.length) {
      sql += ` WHERE ${conditions.join(' AND ')}`;
    }

    sql += ' ORDER BY cs.session_date DESC, s.roll_number ASC LIMIT 500';

    const records = await query(sql, params);
    const formatted = records.map((r) => ({
      ...r,
      section_name: formatSectionName(r.section_name)
    }));
    res.json({ success: true, count: formatted.length, data: formatted });
  } catch (err) {
    next(err);
  }
};

const getDefaultersReport = async (req, res, next) => {
  try {
    const { departmentId, courseId, semesterId, sectionId, subjectId } = req.query;

    const [minSetting] = await query(
      'SELECT setting_value FROM attendance_settings WHERE setting_key = "minimum_attendance_percentage"'
    );
    const minThreshold = parseFloat(minSetting?.setting_value || '75');

    let sql = `
      SELECT 
        s.id as student_id, s.roll_number, s.first_name, s.last_name, s.phone,
        u.email,
        d.code as department_code,
        sec.name as section_name,
        sub.id as subject_id, sub.code as subject_code, sub.name as subject_name,
        COUNT(DISTINCT cs.id) as total_conducted,
        SUM(CASE WHEN ar.status = 'PRESENT' THEN 1 ELSE 0 END) as present_count,
        SUM(CASE WHEN ar.status = 'LATE' THEN 1 ELSE 0 END) as late_count,
        SUM(CASE WHEN ar.status = 'EXCUSED' THEN 1 ELSE 0 END) as excused_count,
        SUM(CASE WHEN ar.status = 'ABSENT' THEN 1 ELSE 0 END) as absent_count
      FROM enrollments e
      JOIN students s ON e.student_id = s.id
      JOIN users u ON s.user_id = u.id
      JOIN subjects sub ON e.subject_id = sub.id
      JOIN sections sec ON e.section_id = sec.id
      JOIN departments d ON sub.department_id = d.id
      LEFT JOIN class_sessions cs ON cs.subject_id = sub.id AND cs.section_id = e.section_id AND cs.status = 'COMPLETED'
      LEFT JOIN attendance_records ar ON ar.session_id = cs.id AND ar.student_id = s.id
      WHERE e.status = 'ACTIVE' AND u.is_active = 1
    `;

    const conditions = [];
    const params = [];

    if (departmentId) {
      conditions.push('d.id = ?');
      params.push(departmentId);
    }
    if (courseId) {
      conditions.push('sub.course_id = ?');
      params.push(courseId);
    }
    if (semesterId) {
      conditions.push('sec.semester_id = ?');
      params.push(semesterId);
    }
    if (sectionId) {
      conditions.push('sec.id = ?');
      params.push(sectionId);
    }
    if (subjectId) {
      conditions.push('sub.id = ?');
      params.push(subjectId);
    }

    if (conditions.length) {
      sql += ` AND ${conditions.join(' AND ')}`;
    }

    sql += ' GROUP BY s.id, s.roll_number, s.first_name, s.last_name, s.phone, u.email, d.code, sec.name, sub.id, sub.code, sub.name HAVING total_conducted > 0';

    const rows = await query(sql, params);

    const defaulters = [];
    for (const row of rows) {
      const stats = calculateAttendanceStats({
        totalConducted: row.total_conducted,
        presentCount: row.present_count,
        lateCount: row.late_count,
        excusedCount: row.excused_count,
        absentCount: row.absent_count,
        minThresholdPercentage: minThreshold
      });

      if (stats.isDefaulter) {
        defaulters.push({
          ...row,
          section_name: formatSectionName(row.section_name),
          ...stats
        });
      }
    }

    res.json({
      success: true,
      minThreshold,
      count: defaulters.length,
      data: defaulters
    });
  } catch (err) {
    next(err);
  }
};

const exportAttendanceExcel = async (req, res, next) => {
  try {
    const { sectionId, subjectId } = req.query;

    let sql = `
      SELECT ar.status, ar.marked_mode, cs.session_date, cs.topic,
             s.roll_number, s.first_name, s.last_name,
             sub.code as subject_code, sub.name as subject_name,
             sec.name as section_name
      FROM attendance_records ar
      JOIN class_sessions cs ON ar.session_id = cs.id
      JOIN students s ON ar.student_id = s.id
      JOIN subjects sub ON cs.subject_id = sub.id
      JOIN sections sec ON cs.section_id = sec.id
      WHERE cs.status = 'COMPLETED'
    `;
    const params = [];
    if (sectionId) {
      sql += ' AND cs.section_id = ?';
      params.push(sectionId);
    }
    if (subjectId) {
      sql += ' AND cs.subject_id = ?';
      params.push(subjectId);
    }
    sql += ' ORDER BY cs.session_date ASC, s.roll_number ASC';

    const records = await query(sql, params);

    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet('Attendance Report');

    worksheet.columns = [
      { header: 'Date', key: 'session_date', width: 14 },
      { header: 'Subject Code', key: 'subject_code', width: 14 },
      { header: 'Subject Name', key: 'subject_name', width: 28 },
      { header: 'Section', key: 'section_name', width: 12 },
      { header: 'Roll Number', key: 'roll_number', width: 14 },
      { header: 'Student Name', key: 'student_name', width: 22 },
      { header: 'Status', key: 'status', width: 14 },
      { header: 'Mode', key: 'marked_mode', width: 12 },
      { header: 'Topic', key: 'topic', width: 30 }
    ];

    // Style Header Row
    worksheet.getRow(1).font = { bold: true, color: { argb: 'FFFFFF' } };
    worksheet.getRow(1).fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: '1E40AF' } // Indigo/Blue
    };

    records.forEach((r) => {
      worksheet.addRow({
        session_date: r.session_date,
        subject_code: r.subject_code,
        subject_name: r.subject_name,
        section_name: formatSectionName(r.section_name),
        roll_number: r.roll_number,
        student_name: `${r.first_name} ${r.last_name}`,
        status: r.status,
        marked_mode: r.marked_mode,
        topic: r.topic || ''
      });
    });

    res.setHeader(
      'Content-Type',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    );
    res.setHeader(
      'Content-Disposition',
      'attachment; filename=' + `attendance_report_${Date.now()}.xlsx`
    );

    await workbook.xlsx.write(res);
    res.end();
  } catch (err) {
    next(err);
  }
};

module.exports = {
  getAttendanceReport,
  getDefaultersReport,
  exportAttendanceExcel
};

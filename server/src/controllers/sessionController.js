const { z } = require('zod');
const { query } = require('../config/db');
const { logAudit } = require('../utils/audit');

const sessionSchema = z.object({
  timetableId: z.coerce.number().optional().nullable(),
  subjectId: z.coerce.number().positive(),
  sectionId: z.coerce.number().positive(),
  classroomId: z.coerce.number().optional().nullable(),
  sessionDate: z.string().optional(), // YYYY-MM-DD
  startTime: z.string().optional(), // HH:MM:SS
  endTime: z.string().optional(),
  topic: z.string().optional(),
  sessionType: z.enum(['REGULAR', 'EXTRA', 'PRACTICAL']).default('REGULAR'),
  attendanceMode: z.enum(['MANUAL', 'QR', 'HYBRID']).default('MANUAL')
});

const createSession = async (req, res, next) => {
  try {
    const data = req.body;
    const facultyId = req.user.facultyId;

    if (!facultyId && req.user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Only faculty can create class sessions' });
    }

    const sessionFacultyId = facultyId || data.facultyId;
    const sessionDate = data.sessionDate || new Date().toISOString().split('T')[0];
    const now = new Date();
    const startTime = data.startTime || `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}:00`;

    const sql = `
      INSERT INTO class_sessions 
      (timetable_id, faculty_id, subject_id, section_id, classroom_id, session_date, start_time, end_time, topic, session_type, status, attendance_mode)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'IN_PROGRESS', ?)
    `;

    const result = await query(sql, [
      data.timetableId || null,
      sessionFacultyId,
      data.subjectId,
      data.sectionId,
      data.classroomId || null,
      sessionDate,
      startTime,
      data.endTime || null,
      data.topic || 'Class Session',
      data.sessionType || 'REGULAR',
      data.attendanceMode || 'MANUAL'
    ]);

    await logAudit({
      userId: req.user.id,
      action: 'CREATE_SESSION',
      entity: 'class_sessions',
      entityId: result.insertId,
      newValues: { subjectId: data.subjectId, sectionId: data.sectionId, date: sessionDate },
      ipAddress: req.ip
    });

    res.status(201).json({
      success: true,
      message: 'Class session started',
      data: {
        id: result.insertId,
        subjectId: data.subjectId,
        sectionId: data.sectionId,
        sessionDate,
        startTime,
        status: 'IN_PROGRESS'
      }
    });
  } catch (err) {
    next(err);
  }
};

const getSessions = async (req, res, next) => {
  try {
    const { facultyId, sectionId, subjectId, date, status } = req.query;
    let sql = `
      SELECT cs.*,
             sub.name as subject_name, sub.code as subject_code,
             sec.name as section_name,
             f.first_name as faculty_first_name, f.last_name as faculty_last_name,
             c.room_number, c.building,
             (SELECT COUNT(*) FROM attendance_records ar WHERE ar.session_id = cs.id) as marked_count,
             (SELECT COUNT(*) FROM attendance_records ar WHERE ar.session_id = cs.id AND ar.status IN ('PRESENT', 'LATE')) as attended_count
      FROM class_sessions cs
      JOIN subjects sub ON cs.subject_id = sub.id
      JOIN sections sec ON cs.section_id = sec.id
      JOIN faculty f ON cs.faculty_id = f.id
      LEFT JOIN classrooms c ON cs.classroom_id = c.id
    `;
    const conditions = [];
    const params = [];

    // If logged in as faculty, default to their sessions
    if (req.user.role === 'faculty') {
      conditions.push('cs.faculty_id = ?');
      params.push(req.user.facultyId);
    } else if (facultyId) {
      conditions.push('cs.faculty_id = ?');
      params.push(facultyId);
    }

    if (sectionId) {
      conditions.push('cs.section_id = ?');
      params.push(sectionId);
    }
    if (subjectId) {
      conditions.push('cs.subject_id = ?');
      params.push(subjectId);
    }
    if (date) {
      conditions.push('cs.session_date = ?');
      params.push(date);
    }
    if (status) {
      conditions.push('cs.status = ?');
      params.push(status);
    }

    if (conditions.length) {
      sql += ` WHERE ${conditions.join(' AND ')}`;
    }

    sql += ' ORDER BY cs.session_date DESC, cs.start_time DESC LIMIT 100';

    const rows = await query(sql, params);
    res.json({ success: true, data: rows });
  } catch (err) {
    next(err);
  }
};

const getSessionById = async (req, res, next) => {
  try {
    const { id } = req.params;
    const sql = `
      SELECT cs.*,
             sub.name as subject_name, sub.code as subject_code,
             sec.name as section_name,
             f.first_name as faculty_first_name, f.last_name as faculty_last_name,
             c.room_number, c.building
      FROM class_sessions cs
      JOIN subjects sub ON cs.subject_id = sub.id
      JOIN sections sec ON cs.section_id = sec.id
      JOIN faculty f ON cs.faculty_id = f.id
      LEFT JOIN classrooms c ON cs.classroom_id = c.id
      WHERE cs.id = ?
    `;
    const rows = await query(sql, [id]);
    if (rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Class session not found' });
    }
    res.json({ success: true, data: rows[0] });
  } catch (err) {
    next(err);
  }
};

const updateSession = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { topic, status, attendanceMode, endTime } = req.body;

    const [existing] = await query('SELECT * FROM class_sessions WHERE id = ?', [id]);
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Class session not found' });
    }

    await query(
      `UPDATE class_sessions
       SET topic = COALESCE(?, topic),
           status = COALESCE(?, status),
           attendance_mode = COALESCE(?, attendance_mode),
           end_time = COALESCE(?, end_time)
       WHERE id = ?`,
      [topic, status, attendanceMode, endTime, id]
    );

    res.json({ success: true, message: 'Session updated successfully' });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  sessionSchema,
  createSession,
  getSessions,
  getSessionById,
  updateSession
};

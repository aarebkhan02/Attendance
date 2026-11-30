const { query } = require('../config/db');

const getDayName = (date = new Date()) => {
  const days = ['SUNDAY', 'MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY'];
  return days[date.getDay()];
};

const getTimetable = async (req, res, next) => {
  try {
    const { sectionId, dayOfWeek, facultyId } = req.query;
    let sql = `
      SELECT t.*,
             sub.name as subject_name, sub.code as subject_code, sub.type as subject_type,
             sec.name as section_name,
             f.first_name as faculty_first_name, f.last_name as faculty_last_name,
             c.room_number, c.building
      FROM timetable t
      JOIN subjects sub ON t.subject_id = sub.id
      JOIN sections sec ON t.section_id = sec.id
      JOIN faculty f ON t.faculty_id = f.id
      LEFT JOIN classrooms c ON t.classroom_id = c.id
    `;
    const conditions = [];
    const params = [];

    if (sectionId) {
      conditions.push('t.section_id = ?');
      params.push(sectionId);
    }
    if (dayOfWeek) {
      conditions.push('t.day_of_week = ?');
      params.push(dayOfWeek);
    }
    if (facultyId) {
      conditions.push('t.faculty_id = ?');
      params.push(facultyId);
    }

    if (conditions.length) {
      sql += ` WHERE ${conditions.join(' AND ')}`;
    }

    sql += ' ORDER BY FIELD(t.day_of_week, "MONDAY", "TUESDAY", "WEDNESDAY", "THURSDAY", "FRIDAY", "SATURDAY"), t.start_time ASC';

    const rows = await query(sql, params);
    res.json({ success: true, data: rows });
  } catch (err) {
    next(err);
  }
};

const getTodayTimetable = async (req, res, next) => {
  try {
    const user = req.user;
    const today = getDayName();

    let sql = `
      SELECT t.*,
             sub.name as subject_name, sub.code as subject_code, sub.type as subject_type,
             sec.name as section_name,
             f.first_name as faculty_first_name, f.last_name as faculty_last_name,
             c.room_number, c.building,
             (SELECT cs.id FROM class_sessions cs 
              WHERE cs.timetable_id = t.id AND cs.session_date = CURDATE() LIMIT 1) as existing_session_id,
             (SELECT cs.status FROM class_sessions cs 
              WHERE cs.timetable_id = t.id AND cs.session_date = CURDATE() LIMIT 1) as session_status
      FROM timetable t
      JOIN subjects sub ON t.subject_id = sub.id
      JOIN sections sec ON t.section_id = sec.id
      JOIN faculty f ON t.faculty_id = f.id
      LEFT JOIN classrooms c ON t.classroom_id = c.id
      WHERE t.day_of_week = ?
    `;
    const params = [today];

    if (user.role === 'student') {
      const studentSectionId = user.student?.current_section_id;
      if (!studentSectionId) {
        return res.json({ success: true, today, data: [] });
      }
      sql += ' AND t.section_id = ?';
      params.push(studentSectionId);
    } else if (user.role === 'faculty') {
      const facultyId = user.facultyId;
      if (!facultyId) {
        return res.json({ success: true, today, data: [] });
      }
      sql += ' AND t.faculty_id = ?';
      params.push(facultyId);
    }

    sql += ' ORDER BY t.start_time ASC';

    const rows = await query(sql, params);
    res.json({ success: true, today, data: rows });
  } catch (err) {
    next(err);
  }
};

const createTimetableEntry = async (req, res, next) => {
  try {
    const { subjectId, sectionId, facultyId, classroomId, dayOfWeek, startTime, endTime } = req.body;
    const result = await query(
      `INSERT INTO timetable (subject_id, section_id, faculty_id, classroom_id, day_of_week, start_time, end_time)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [subjectId, sectionId, facultyId, classroomId || null, dayOfWeek, startTime, endTime]
    );
    res.status(201).json({ success: true, data: { id: result.insertId } });
  } catch (err) {
    next(err);
  }
};

const deleteTimetableEntry = async (req, res, next) => {
  try {
    const { id } = req.params;
    await query('DELETE FROM timetable WHERE id = ?', [id]);
    res.json({ success: true, message: 'Timetable entry deleted successfully' });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  getTimetable,
  getTodayTimetable,
  createTimetableEntry,
  deleteTimetableEntry
};

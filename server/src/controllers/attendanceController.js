const { z } = require('zod');
const { query, withTransaction } = require('../config/db');
const { logAudit } = require('../utils/audit');
const { calculateAttendanceStats } = require('../utils/attendanceCalculator');

const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;
const WEEKDAY_NAMES = ['SUNDAY', 'MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY'];

function isValidIsoDate(dateStr) {
  if (typeof dateStr !== 'string' || !DATE_REGEX.test(dateStr)) return false;
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return (
    dt.getUTCFullYear() === y &&
    dt.getUTCMonth() === m - 1 &&
    dt.getUTCDate() === d
  );
}

const manualAttendanceSchema = z.object({
  sessionId: z.coerce.number().positive(),
  records: z.array(
    z.object({
      studentId: z.coerce.number().positive(),
      status: z.enum(['PRESENT', 'ABSENT', 'LATE', 'EXCUSED', 'UNMARKED']),
      remarks: z.string().optional().nullable()
    })
  ).min(1, 'At least one student record is required')
});

const attendanceSheetSchema = z.object({
  sectionId: z.coerce.number().int().positive('Valid sectionId is required'),
  subjectId: z.coerce.number().int().positive('Valid subjectId is required'),
  date: z.string().refine(isValidIsoDate, 'Valid attendance date (YYYY-MM-DD) is required'),
  topic: z.string().max(255).optional().nullable(),
  records: z.array(
    z.object({
      studentId: z.coerce.number().int().positive('Valid studentId is required'),
      status: z.enum(['PRESENT', 'ABSENT', 'LATE', 'EXCUSED', 'UNMARKED']),
      remarks: z.string().max(255).optional().nullable()
    })
  ).min(1, 'At least one student attendance record is required')
});

const patchAttendanceSchema = z.object({
  status: z.enum(['PRESENT', 'ABSENT', 'LATE', 'EXCUSED']),
  remarks: z.string().optional().nullable(),
  reason: z.string().min(3, 'A mandatory reason is required for editing finalized attendance records')
});

const getAttendanceBySession = async (req, res, next) => {
  try {
    const { id } = req.params; // session_id

    const [session] = await query(
      `SELECT cs.*,
              sub.name as subject_name, sub.code as subject_code,
              sec.name as section_name,
              f.first_name as faculty_first_name, f.last_name as faculty_last_name
       FROM class_sessions cs
       JOIN subjects sub ON cs.subject_id = sub.id
       JOIN sections sec ON cs.section_id = sec.id
       JOIN faculty f ON cs.faculty_id = f.id
       WHERE cs.id = ?`,
      [id]
    );

    if (!session) {
      return res.status(404).json({ success: false, message: 'Class session not found' });
    }

    // Retrieve all students enrolled in this subject and section
    const sql = `
      SELECT s.id as student_id, s.admission_number, s.roll_number, s.first_name, s.last_name,
             COALESCE(ar.id, NULL) as attendance_id,
             COALESCE(ar.status, 'UNMARKED') as status,
             ar.marked_mode,
             ar.remarks,
             ar.marked_at,
             ar.updated_at
      FROM enrollments e
      JOIN students s ON e.student_id = s.id
      JOIN users u ON s.user_id = u.id
      LEFT JOIN attendance_records ar ON ar.session_id = ? AND ar.student_id = s.id
      WHERE e.subject_id = ? AND e.section_id = ? AND e.status = 'ACTIVE' AND u.is_active = 1
      ORDER BY s.roll_number ASC
    `;

    const students = await query(sql, [id, session.subject_id, session.section_id]);

    res.json({
      success: true,
      session,
      students
    });
  } catch (err) {
    next(err);
  }
};

async function resolveSessionFacultyId(conn, reqUser, subjectId, sectionId, departmentId) {
  if (reqUser?.facultyId) {
    return reqUser.facultyId;
  }

  const [faRows] = await conn.execute(
    'SELECT faculty_id FROM faculty_assignments WHERE subject_id = ? AND section_id = ? ORDER BY id ASC LIMIT 1',
    [subjectId, sectionId]
  );
  if (faRows[0]?.faculty_id) return faRows[0].faculty_id;

  const [ttRows] = await conn.execute(
    'SELECT faculty_id FROM timetable WHERE subject_id = ? AND section_id = ? ORDER BY id ASC LIMIT 1',
    [subjectId, sectionId]
  );
  if (ttRows[0]?.faculty_id) return ttRows[0].faculty_id;

  if (departmentId) {
    const [deptFacRows] = await conn.execute(
      'SELECT id FROM faculty WHERE department_id = ? ORDER BY id ASC LIMIT 1',
      [departmentId]
    );
    if (deptFacRows[0]?.id) return deptFacRows[0].id;
  }

  const [anyFacRows] = await conn.execute('SELECT id FROM faculty ORDER BY id ASC LIMIT 1');
  if (anyFacRows[0]?.id) return anyFacRows[0].id;

  return null;
}

const getAttendanceSheet = async (req, res, next) => {
  try {
    const sectionId = Number(req.query.sectionId);
    const subjectId = Number(req.query.subjectId);
    const date = String(req.query.date || '').trim();

    if (!Number.isInteger(sectionId) || sectionId < 1) {
      return res.status(400).json({ success: false, message: 'Valid sectionId is required' });
    }
    if (!Number.isInteger(subjectId) || subjectId < 1) {
      return res.status(400).json({ success: false, message: 'Valid subjectId is required' });
    }
    if (!isValidIsoDate(date)) {
      return res.status(400).json({ success: false, message: 'Valid attendance date (YYYY-MM-DD) is required' });
    }

    const [section] = await query(
      `SELECT sec.id, sec.name, sec.semester_id, sem.course_id, sem.semester_number
       FROM sections sec
       JOIN semesters sem ON sec.semester_id = sem.id
       WHERE sec.id = ?`,
      [sectionId]
    );
    if (!section) {
      return res.status(404).json({ success: false, message: 'Section not found' });
    }

    const [subject] = await query(
      'SELECT id, department_id, course_id, semester_number, code, name, type FROM subjects WHERE id = ?',
      [subjectId]
    );
    if (!subject) {
      return res.status(404).json({ success: false, message: 'Subject not found' });
    }

    const preferredFacultyId = req.user.facultyId || 0;
    const [existingSession] = await query(
      `SELECT cs.*,
              f.first_name AS faculty_first_name,
              f.last_name AS faculty_last_name
       FROM class_sessions cs
       LEFT JOIN faculty f ON cs.faculty_id = f.id
       WHERE cs.subject_id = ? AND cs.section_id = ? AND cs.session_date = ? AND cs.status != 'CANCELLED'
       ORDER BY (cs.faculty_id = ?) DESC, cs.id DESC
       LIMIT 1`,
      [subjectId, sectionId, date, preferredFacultyId]
    );

    const sessionId = existingSession ? existingSession.id : -1;

    const students = await query(
      `SELECT DISTINCT
              s.id AS student_id,
              s.admission_number,
              s.roll_number,
              s.first_name,
              s.last_name,
              ar.id AS attendance_id,
              COALESCE(ar.status, 'UNMARKED') AS status,
              ar.marked_mode,
              ar.remarks,
              ar.marked_at,
              ar.updated_at
       FROM students s
       JOIN users u ON s.user_id = u.id
       LEFT JOIN enrollments e
         ON e.student_id = s.id AND e.subject_id = ? AND e.section_id = ? AND e.status = 'ACTIVE'
       LEFT JOIN attendance_records ar
         ON ar.session_id = ? AND ar.student_id = s.id
       WHERE u.is_active = 1
         AND (s.current_section_id = ? OR e.id IS NOT NULL)
       ORDER BY s.roll_number ASC`,
      [subjectId, sectionId, sessionId, sectionId]
    );

    res.json({
      success: true,
      session: existingSession || null,
      section,
      subject,
      date,
      students
    });
  } catch (err) {
    next(err);
  }
};

const saveAttendanceByDate = async (req, res) => {
  try {
    const { sectionId, subjectId, date, topic, records } = req.body;
    const userId = req.user.id;

    // Deduplicate incoming records by studentId (last entry wins)
    const dedupMap = new Map();
    for (const rec of records) {
      dedupMap.set(Number(rec.studentId), {
        studentId: Number(rec.studentId),
        status: rec.status,
        remarks: rec.remarks ? String(rec.remarks).trim() : null
      });
    }
    const dedupedRecords = Array.from(dedupMap.values());

    const txResult = await withTransaction(async (conn) => {
      const [sectionRows] = await conn.execute(
        `SELECT sec.id, sec.name, sem.course_id, sem.semester_number
         FROM sections sec
         JOIN semesters sem ON sec.semester_id = sem.id
         WHERE sec.id = ?`,
        [sectionId]
      );
      const section = sectionRows[0];
      if (!section) {
        const err = new Error('Section not found');
        err.statusCode = 404;
        throw err;
      }

      const [subjectRows] = await conn.execute(
        'SELECT id, department_id, course_id, semester_number, code, name, type FROM subjects WHERE id = ?',
        [subjectId]
      );
      const subject = subjectRows[0];
      if (!subject) {
        const err = new Error('Subject not found');
        err.statusCode = 404;
        throw err;
      }

      const [validStudents] = await conn.execute(
        `SELECT DISTINCT s.id
         FROM students s
         JOIN users u ON s.user_id = u.id
         LEFT JOIN enrollments e
           ON e.student_id = s.id AND e.subject_id = ? AND e.section_id = ? AND e.status = 'ACTIVE'
         WHERE u.is_active = 1
           AND (s.current_section_id = ? OR e.id IS NOT NULL)`,
        [subjectId, sectionId, sectionId]
      );
      const validStudentSet = new Set(validStudents.map((r) => Number(r.id)));
      for (const rec of dedupedRecords) {
        if (!validStudentSet.has(rec.studentId)) {
          const err = new Error('One or more selected students do not belong to this section');
          err.statusCode = 400;
          throw err;
        }
      }

      const preferredFacultyId = req.user.facultyId || 0;
      const [existingSessions] = await conn.execute(
        `SELECT * FROM class_sessions
         WHERE subject_id = ? AND section_id = ? AND session_date = ? AND status != 'CANCELLED'
         ORDER BY (faculty_id = ?) DESC, id DESC
         LIMIT 1
         FOR UPDATE`,
        [subjectId, sectionId, date, preferredFacultyId]
      );

      let session = existingSessions[0] || null;
      const hasMarkedRecords = dedupedRecords.some((r) => r.status !== 'UNMARKED');

      if (!session && !hasMarkedRecords) {
        const err = new Error('Please mark attendance for at least one student before saving.');
        err.statusCode = 400;
        throw err;
      }

      let sessionId;
      let createdSession = false;

      if (!session) {
        const facultyId = await resolveSessionFacultyId(
          conn,
          req.user,
          subjectId,
          sectionId,
          subject.department_id
        );
        if (!facultyId) {
          const err = new Error(
            'Cannot create a class session because no faculty profile exists in the system.'
          );
          err.statusCode = 400;
          throw err;
        }

        const [yy, mm, dd] = date.split('-').map(Number);
        const dayName = WEEKDAY_NAMES[new Date(Date.UTC(yy, mm - 1, dd)).getUTCDay()];
        let timetableSlot = null;
        if (dayName !== 'SUNDAY') {
          const [ttRows] = await conn.execute(
            `SELECT id, classroom_id, start_time, end_time
             FROM timetable
             WHERE subject_id = ? AND section_id = ? AND day_of_week = ?
             ORDER BY (faculty_id = ?) DESC, start_time ASC
             LIMIT 1`,
            [subjectId, sectionId, dayName, facultyId]
          );
          timetableSlot = ttRows[0] || null;
        }

        const sessionType = subject.type === 'PRACTICAL' ? 'PRACTICAL' : 'REGULAR';
        const sessionTopic = topic?.trim() || `${subject.code} Manual Attendance`;

        const [insertSessionRes] = await conn.execute(
          `INSERT INTO class_sessions
             (timetable_id, faculty_id, subject_id, section_id, classroom_id, session_date, start_time, end_time, topic, session_type, status, attendance_mode, finalized_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'COMPLETED', 'MANUAL', NOW())`,
          [
            timetableSlot?.id || null,
            facultyId,
            subjectId,
            sectionId,
            timetableSlot?.classroom_id || null,
            date,
            timetableSlot?.start_time || '09:00:00',
            timetableSlot?.end_time || null,
            sessionTopic,
            sessionType
          ]
        );

        sessionId = insertSessionRes.insertId;
        createdSession = true;
      } else {
        sessionId = session.id;
        await conn.execute(
          `UPDATE class_sessions
           SET status = 'COMPLETED',
               finalized_at = COALESCE(finalized_at, NOW()),
               attendance_mode = CASE WHEN attendance_mode = 'QR' THEN 'HYBRID' ELSE attendance_mode END
           WHERE id = ?`,
          [sessionId]
        );
      }

      const [existingAttRows] = await conn.execute(
        'SELECT student_id FROM attendance_records WHERE session_id = ?',
        [sessionId]
      );
      const existingAttSet = new Set(existingAttRows.map((r) => Number(r.student_id)));

      let savedCount = 0;
      for (const rec of dedupedRecords) {
        if (rec.status === 'UNMARKED' && !existingAttSet.has(rec.studentId)) {
          continue;
        }

        await conn.execute(
          `INSERT INTO attendance_records
             (session_id, student_id, status, marked_mode, remarks, updated_by)
           VALUES (?, ?, ?, 'MANUAL', ?, ?)
           ON DUPLICATE KEY UPDATE
             status = VALUES(status),
             marked_mode = CASE
               WHEN attendance_records.status = VALUES(status) THEN attendance_records.marked_mode
               ELSE 'MANUAL'
             END,
             remarks = VALUES(remarks),
             updated_by = VALUES(updated_by)`,
          [sessionId, rec.studentId, rec.status, rec.remarks || null, userId]
        );
        savedCount++;
      }

      return { sessionId, createdSession, savedCount, date };
    });

    await logAudit({
      userId,
      action: 'SAVE_ATTENDANCE_BY_DATE',
      entity: 'attendance_records',
      entityId: txResult.sessionId,
      newValues: {
        sectionId,
        subjectId,
        date,
        createdSession: txResult.createdSession,
        savedCount: txResult.savedCount
      },
      ipAddress: req.ip
    });

    return res.json({
      success: true,
      message: txResult.createdSession
        ? `Saved attendance for ${txResult.savedCount} student(s) on ${date}.`
        : `Updated attendance for ${txResult.savedCount} student(s) on ${date}.`,
      data: txResult
    });
  } catch (err) {
    if (err?.statusCode === 400 || err?.statusCode === 404) {
      return res.status(err.statusCode).json({ success: false, message: err.message });
    }
    console.error('Error saving attendance by date:', err);
    return res.status(500).json({
      success: false,
      message: 'Failed to save attendance. All changes were rolled back.'
    });
  }
};

const submitManualAttendance = async (req, res, next) => {
  try {
    const { sessionId, records } = req.body;
    const userId = req.user.id;

    // Check session
    const [session] = await query('SELECT * FROM class_sessions WHERE id = ?', [sessionId]);
    if (!session) {
      return res.status(404).json({ success: false, message: 'Class session not found' });
    }

    if (session.status === 'CANCELLED') {
      return res.status(400).json({ success: false, message: 'Cannot record attendance for a cancelled session' });
    }

    await withTransaction(async (conn) => {
      for (const rec of records) {
        await conn.execute(
          `INSERT INTO attendance_records 
           (session_id, student_id, status, marked_mode, remarks, updated_by)
           VALUES (?, ?, ?, 'MANUAL', ?, ?)
           ON DUPLICATE KEY UPDATE 
             status = VALUES(status),
             marked_mode = VALUES(marked_mode),
             remarks = VALUES(remarks),
             updated_by = VALUES(updated_by)`,
          [sessionId, rec.studentId, rec.status, rec.remarks || null, userId]
        );
      }
    });

    await logAudit({
      userId,
      action: 'BULK_MANUAL_ATTENDANCE',
      entity: 'attendance_records',
      entityId: sessionId,
      newValues: { totalRecords: records.length },
      ipAddress: req.ip
    });

    res.json({
      success: true,
      message: `Successfully saved attendance for ${records.length} students`
    });
  } catch (err) {
    next(err);
  }
};

const patchAttendanceRecord = async (req, res, next) => {
  try {
    const { id } = req.params; // attendance_record id
    const { status, remarks, reason } = req.body;
    const userId = req.user.id;

    const [existing] = await query(
      `SELECT ar.*, s.roll_number, s.first_name, s.last_name, cs.session_date, sub.name as subject_name
       FROM attendance_records ar
       JOIN students s ON ar.student_id = s.id
       JOIN class_sessions cs ON ar.session_id = cs.id
       JOIN subjects sub ON cs.subject_id = sub.id
       WHERE ar.id = ?`,
      [id]
    );

    if (!existing) {
      return res.status(404).json({ success: false, message: 'Attendance record not found' });
    }

    await query(
      `UPDATE attendance_records
       SET status = ?, remarks = ?, updated_by = ?
       WHERE id = ?`,
      [status, remarks || existing.remarks, userId, id]
    );

    await logAudit({
      userId,
      action: 'EDIT_ATTENDANCE',
      entity: 'attendance_records',
      entityId: id,
      oldValues: { status: existing.status, remarks: existing.remarks },
      newValues: { status, remarks, studentRoll: existing.roll_number },
      reason,
      ipAddress: req.ip
    });

    res.json({
      success: true,
      message: 'Attendance record updated successfully with audit trail'
    });
  } catch (err) {
    next(err);
  }
};

const finalizeAttendance = async (req, res, next) => {
  try {
    const { sessionId } = req.body;
    const userId = req.user.id;

    const [session] = await query('SELECT * FROM class_sessions WHERE id = ?', [sessionId]);
    if (!session) {
      return res.status(404).json({ success: false, message: 'Session not found' });
    }

    // Set status to COMPLETED and finalized_at = NOW()
    await query(
      `UPDATE class_sessions 
       SET status = 'COMPLETED', finalized_at = NOW() 
       WHERE id = ?`,
      [sessionId]
    );

    await logAudit({
      userId,
      action: 'FINALIZE_SESSION',
      entity: 'class_sessions',
      entityId: sessionId,
      ipAddress: req.ip
    });

    // Check attendance threshold and notify any student who drops below threshold
    const [minSetting] = await query(
      'SELECT setting_value FROM attendance_settings WHERE setting_key = "minimum_attendance_percentage"'
    );
    const minThreshold = parseFloat(minSetting?.setting_value || '75');

    // Run background check for low attendance notifications in this subject
    const enrolledStudents = await query(
      `SELECT s.id as student_id, s.user_id, s.roll_number
       FROM enrollments e
       JOIN students s ON e.student_id = s.id
       WHERE e.subject_id = ? AND e.section_id = ? AND e.status = 'ACTIVE'`,
      [session.subject_id, session.section_id]
    );

    for (const st of enrolledStudents) {
      const [counts] = await query(
        `SELECT 
           COUNT(DISTINCT cs.id) as total_conducted,
           SUM(CASE WHEN ar.status = 'PRESENT' THEN 1 ELSE 0 END) as present_count,
           SUM(CASE WHEN ar.status = 'LATE' THEN 1 ELSE 0 END) as late_count,
           SUM(CASE WHEN ar.status = 'EXCUSED' THEN 1 ELSE 0 END) as excused_count,
           SUM(CASE WHEN ar.status = 'ABSENT' THEN 1 ELSE 0 END) as absent_count
         FROM class_sessions cs
         LEFT JOIN attendance_records ar ON ar.session_id = cs.id AND ar.student_id = ?
         WHERE cs.subject_id = ? AND cs.section_id = ? AND cs.status = 'COMPLETED'`,
        [st.student_id, session.subject_id, session.section_id]
      );

      const stats = calculateAttendanceStats({
        totalConducted: counts?.total_conducted || 0,
        presentCount: counts?.present_count || 0,
        lateCount: counts?.late_count || 0,
        excusedCount: counts?.excused_count || 0,
        absentCount: counts?.absent_count || 0,
        minThresholdPercentage: minThreshold
      });

      if (stats.isDefaulter && stats.totalConducted >= 3) {
        await query(
          `INSERT INTO notifications (user_id, title, message, type, link)
           VALUES (?, 'Attendance Alert: Below Threshold', ?, 'ALERT', '/student/attendance')`,
          [
            st.user_id,
            `Your attendance in this course is ${stats.percentage}%, which is below the mandatory ${minThreshold}%. You need to attend ${stats.classesNeededToReachThreshold} consecutive classes to recover.`
          ]
        );
      }
    }

    res.json({
      success: true,
      message: 'Attendance finalized successfully and session closed.'
    });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  manualAttendanceSchema,
  attendanceSheetSchema,
  patchAttendanceSchema,
  getAttendanceBySession,
  getAttendanceSheet,
  saveAttendanceByDate,
  submitManualAttendance,
  patchAttendanceRecord,
  finalizeAttendance
};

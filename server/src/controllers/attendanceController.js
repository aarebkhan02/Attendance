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

const manualClassAttendanceSchema = z.object({
  departmentId: z.coerce.number().int().positive('Valid departmentId is required'),
  courseId: z.coerce.number().int().positive('Valid courseId is required'),
  semesterId: z.coerce.number().int().positive('Valid semesterId is required'),
  sectionId: z.coerce.number().int().positive('Valid sectionId is required'),
  date: z.string().refine(isValidIsoDate, 'Valid attendance date (YYYY-MM-DD) is required'),
  records: z.array(
    z.object({
      studentId: z.coerce.number().int().positive('Valid studentId is required'),
      status: z.enum(['PRESENT', 'ABSENT']),
      remarks: z.string().max(255).optional().nullable()
    })
  ).min(1, 'Please mark attendance for at least one student')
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

async function runExec(executor, sql, params) {
  if (typeof executor.execute === 'function') {
    const [rows] = await executor.execute(sql, params);
    return rows;
  }
  return executor(sql, params);
}

async function verifyAcademicSectionChain(executor, { departmentId, courseId, semesterId, sectionId }) {
  const rows = await runExec(
    executor,
    `SELECT sec.id AS section_id, sec.name AS section_name,
            sem.id AS semester_id, sem.semester_number,
            c.id AS course_id, c.code AS course_code,
            d.id AS department_id
     FROM sections sec
     JOIN semesters sem ON sec.semester_id = sem.id
     JOIN courses c ON sem.course_id = c.id
     JOIN departments d ON c.department_id = d.id
     WHERE sec.id = ?`,
    [sectionId]
  );
  const chain = rows[0];
  if (!chain) {
    const err = new Error('Selected section was not found.');
    err.statusCode = 404;
    throw err;
  }
  if (
    Number(chain.semester_id) !== Number(semesterId) ||
    Number(chain.course_id) !== Number(courseId) ||
    Number(chain.department_id) !== Number(departmentId)
  ) {
    const err = new Error('Selected section does not match the chosen department, degree course, and semester.');
    err.statusCode = 400;
    throw err;
  }
  return chain;
}

async function resolveSessionContext(conn, reqUser, chain, date) {
  const [yy, mm, dd] = date.split('-').map(Number);
  const dayName = WEEKDAY_NAMES[new Date(Date.UTC(yy, mm - 1, dd)).getUTCDay()];

  const [ttDayRows] = dayName !== 'SUNDAY'
    ? await conn.execute(
        `SELECT id, subject_id, faculty_id, classroom_id, start_time, end_time
         FROM timetable
         WHERE section_id = ? AND day_of_week = ?
         ORDER BY start_time ASC, id ASC
         LIMIT 1`,
        [chain.section_id, dayName]
      )
    : [[]];

  const [ttAnyRows] = await conn.execute(
    `SELECT id, subject_id, faculty_id, classroom_id, start_time, end_time
     FROM timetable
     WHERE section_id = ?
     ORDER BY id ASC
     LIMIT 1`,
    [chain.section_id]
  );

  const [faRows] = await conn.execute(
    `SELECT subject_id, faculty_id
     FROM faculty_assignments
     WHERE section_id = ?
     ORDER BY id ASC
     LIMIT 1`,
    [chain.section_id]
  );

  const ttSlot = ttDayRows[0] || null;
  const fallbackTt = ttSlot || ttAnyRows[0] || null;
  const faSlot = faRows[0] || null;

  let subjectId = faSlot?.subject_id || fallbackTt?.subject_id || null;
  if (!subjectId) {
    const [subExact] = await conn.execute(
      'SELECT id FROM subjects WHERE course_id = ? AND semester_number = ? ORDER BY id ASC LIMIT 1',
      [chain.course_id, chain.semester_number]
    );
    subjectId = subExact[0]?.id || null;
  }
  if (!subjectId) {
    const [subCourse] = await conn.execute(
      'SELECT id FROM subjects WHERE course_id = ? ORDER BY id ASC LIMIT 1',
      [chain.course_id]
    );
    subjectId = subCourse[0]?.id || null;
  }
  if (!subjectId) {
    const [subDept] = await conn.execute(
      'SELECT id FROM subjects WHERE department_id = ? ORDER BY id ASC LIMIT 1',
      [chain.department_id]
    );
    subjectId = subDept[0]?.id || null;
  }
  if (!subjectId) {
    const [subAny] = await conn.execute('SELECT id FROM subjects ORDER BY id ASC LIMIT 1');
    subjectId = subAny[0]?.id || null;
  }
  if (!subjectId) {
    const err = new Error('Cannot create attendance session because no subject exists in the database.');
    err.statusCode = 400;
    throw err;
  }

  let facultyId = reqUser?.facultyId || faSlot?.faculty_id || fallbackTt?.faculty_id || null;
  if (!facultyId) {
    const [facDept] = await conn.execute(
      'SELECT id FROM faculty WHERE department_id = ? ORDER BY id ASC LIMIT 1',
      [chain.department_id]
    );
    facultyId = facDept[0]?.id || null;
  }
  if (!facultyId) {
    const [facAny] = await conn.execute('SELECT id FROM faculty ORDER BY id ASC LIMIT 1');
    facultyId = facAny[0]?.id || null;
  }
  if (!facultyId) {
    const err = new Error('Cannot create attendance session because no faculty record exists in the database.');
    err.statusCode = 400;
    throw err;
  }

  const now = new Date();
  const currentTime = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}:00`;

  return {
    timetableId: ttSlot?.id || null,
    facultyId,
    subjectId,
    classroomId: ttSlot?.classroom_id || null,
    startTime: ttSlot?.start_time || currentTime,
    endTime: ttSlot?.end_time || null
  };
}

const getManualClassStudents = async (req, res, next) => {
  try {
    const departmentId = Number(req.query.departmentId);
    const courseId = Number(req.query.courseId);
    const semesterId = Number(req.query.semesterId);
    const sectionId = Number(req.query.sectionId);
    const date = String(req.query.date || '').trim();

    if (
      !Number.isInteger(departmentId) || departmentId < 1 ||
      !Number.isInteger(courseId) || courseId < 1 ||
      !Number.isInteger(semesterId) || semesterId < 1 ||
      !Number.isInteger(sectionId) || sectionId < 1
    ) {
      return res.status(400).json({
        success: false,
        message: 'Valid Department, Degree Course, Semester, and Section are required.'
      });
    }

    if (!isValidIsoDate(date)) {
      return res.status(400).json({
        success: false,
        message: 'Valid Attendance Date (YYYY-MM-DD) is required.'
      });
    }

    await verifyAcademicSectionChain(query, { departmentId, courseId, semesterId, sectionId });

    const [existingSession] = await query(
      `SELECT cs.id, cs.subject_id, cs.faculty_id, cs.session_date, cs.start_time, cs.status, cs.attendance_mode
       FROM class_sessions cs
       WHERE cs.section_id = ? AND cs.session_date = ? AND cs.status != 'CANCELLED'
       ORDER BY (cs.attendance_mode = 'MANUAL') DESC, cs.id DESC
       LIMIT 1`,
      [sectionId, date]
    );

    const sessionId = existingSession ? existingSession.id : -1;

    const students = await query(
      `SELECT s.id AS student_id,
              s.roll_number,
              s.admission_number,
              s.first_name,
              s.last_name,
              ar.id AS attendance_id,
              ar.status AS existing_status,
              ar.marked_mode,
              ar.remarks
       FROM students s
       JOIN users u ON s.user_id = u.id
       LEFT JOIN attendance_records ar
         ON ar.session_id = ? AND ar.student_id = s.id
       WHERE u.is_active = 1
         AND s.department_id = ?
         AND s.current_course_id = ?
         AND s.current_semester_id = ?
         AND s.current_section_id = ?
       ORDER BY s.roll_number ASC`,
      [sessionId, departmentId, courseId, semesterId, sectionId]
    );

    return res.json({
      success: true,
      existingSession: existingSession || null,
      date,
      students
    });
  } catch (err) {
    if (err?.statusCode === 400 || err?.statusCode === 404) {
      return res.status(err.statusCode).json({ success: false, message: err.message });
    }
    next(err);
  }
};

const saveManualClassAttendance = async (req, res) => {
  try {
    const { departmentId, courseId, semesterId, sectionId, date, records } = req.body;
    const userId = req.user.id;

    // Deduplicate submitted records by studentId (last write wins)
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
      const chain = await verifyAcademicSectionChain(conn, {
        departmentId,
        courseId,
        semesterId,
        sectionId
      });

      const [sectionStudents] = await conn.execute(
        `SELECT s.id
         FROM students s
         JOIN users u ON s.user_id = u.id
         WHERE u.is_active = 1
           AND s.department_id = ?
           AND s.current_course_id = ?
           AND s.current_semester_id = ?
           AND s.current_section_id = ?`,
        [departmentId, courseId, semesterId, sectionId]
      );
      const validStudentIds = new Set(sectionStudents.map((r) => Number(r.id)));

      for (const rec of dedupedRecords) {
        if (!validStudentIds.has(rec.studentId)) {
          const err = new Error('One or more selected students do not belong to the chosen section.');
          err.statusCode = 400;
          throw err;
        }
      }

      const [existingSessions] = await conn.execute(
        `SELECT * FROM class_sessions
         WHERE section_id = ? AND session_date = ? AND status != 'CANCELLED'
         ORDER BY (attendance_mode = 'MANUAL') DESC, id DESC
         LIMIT 1
         FOR UPDATE`,
        [sectionId, date]
      );

      let sessionId;
      let createdSession = false;

      if (existingSessions[0]) {
        sessionId = existingSessions[0].id;
        await conn.execute(
          `UPDATE class_sessions
           SET status = 'COMPLETED',
               finalized_at = COALESCE(finalized_at, NOW()),
               attendance_mode = CASE WHEN attendance_mode = 'QR' THEN 'HYBRID' ELSE attendance_mode END
           WHERE id = ?`,
          [sessionId]
        );
      } else {
        const ctx = await resolveSessionContext(conn, req.user, chain, date);
        const [insertRes] = await conn.execute(
          `INSERT INTO class_sessions
             (timetable_id, faculty_id, subject_id, section_id, classroom_id, session_date, start_time, end_time, topic, session_type, status, attendance_mode, finalized_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'REGULAR', 'COMPLETED', 'MANUAL', NOW())`,
          [
            ctx.timetableId,
            ctx.facultyId,
            ctx.subjectId,
            sectionId,
            ctx.classroomId,
            date,
            ctx.startTime,
            ctx.endTime,
            `Manual Attendance - ${chain.section_name}`
          ]
        );
        sessionId = insertRes.insertId;
        createdSession = true;
      }

      for (const rec of dedupedRecords) {
        await conn.execute(
          `INSERT INTO attendance_records
             (session_id, student_id, status, marked_mode, remarks, updated_by)
           VALUES (?, ?, ?, 'MANUAL', ?, ?)
           ON DUPLICATE KEY UPDATE
             status = VALUES(status),
             marked_mode = 'MANUAL',
             remarks = COALESCE(VALUES(remarks), attendance_records.remarks),
             updated_by = VALUES(updated_by)`,
          [sessionId, rec.studentId, rec.status, rec.remarks || null, userId]
        );
      }

      return {
        sessionId,
        createdSession,
        savedCount: dedupedRecords.length,
        date
      };
    });

    await logAudit({
      userId,
      action: 'MANUAL_CLASS_ATTENDANCE',
      entity: 'attendance_records',
      entityId: txResult.sessionId,
      newValues: {
        sectionId,
        date,
        createdSession: txResult.createdSession,
        savedCount: txResult.savedCount
      },
      ipAddress: req.ip
    });

    return res.json({
      success: true,
      message: `Saved attendance for ${txResult.savedCount} student(s) on ${date}.`,
      data: txResult
    });
  } catch (err) {
    if (err?.statusCode === 400 || err?.statusCode === 404) {
      return res.status(err.statusCode).json({ success: false, message: err.message });
    }
    console.error('Error saving manual class attendance:', err);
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
  manualClassAttendanceSchema,
  patchAttendanceSchema,
  getAttendanceBySession,
  getManualClassStudents,
  saveManualClassAttendance,
  submitManualAttendance,
  patchAttendanceRecord,
  finalizeAttendance
};

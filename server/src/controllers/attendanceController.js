const { z } = require('zod');
const { query, withTransaction } = require('../config/db');
const { logAudit } = require('../utils/audit');
const { calculateAttendanceStats } = require('../utils/attendanceCalculator');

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
  patchAttendanceSchema,
  getAttendanceBySession,
  submitManualAttendance,
  patchAttendanceRecord,
  finalizeAttendance
};

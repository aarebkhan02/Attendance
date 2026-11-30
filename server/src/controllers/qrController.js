const crypto = require('crypto');
const { z } = require('zod');
const { query } = require('../config/db');
const { logAudit } = require('../utils/audit');

const generateSchema = z.object({
  sessionId: z.coerce.number().positive()
});

const verifySchema = z.object({
  token: z.string().min(10, 'Invalid token')
});

const hashToken = (token) => {
  return crypto.createHash('sha256').update(token).digest('hex');
};

const generateQrToken = async (req, res, next) => {
  try {
    const { sessionId } = req.body;

    const [session] = await query(
      'SELECT id, faculty_id, status FROM class_sessions WHERE id = ?',
      [sessionId]
    );

    if (!session) {
      return res.status(404).json({ success: false, message: 'Class session not found' });
    }

    if (session.status !== 'IN_PROGRESS') {
      return res.status(400).json({
        success: false,
        message: 'Cannot generate QR code for a session that is not in progress. Start the session first.'
      });
    }

    // Faculty authorization: faculty can only generate QR for their own session
    if (req.user.role === 'faculty' && session.faculty_id !== req.user.facultyId) {
      return res.status(403).json({ success: false, message: 'Unauthorized for this class session' });
    }

    // Get validity duration setting
    const [setting] = await query(
      'SELECT setting_value FROM attendance_settings WHERE setting_key = "qr_token_validity_seconds"'
    );
    const validitySeconds = parseInt(setting?.setting_value || '45', 10);

    // Generate cryptographic random token
    const rawToken = crypto.randomBytes(32).toString('hex');
    const tokenHash = hashToken(rawToken);

    // Deactivate previous active tokens for this session
    await query('UPDATE qr_tokens SET is_active = 0 WHERE session_id = ?', [sessionId]);

    // Insert new token
    await query(
      `INSERT INTO qr_tokens (session_id, token_hash, expires_at, is_active)
       VALUES (?, ?, DATE_ADD(NOW(), INTERVAL ? SECOND), 1)`,
      [sessionId, tokenHash, validitySeconds]
    );

    // Ensure session attendance mode is set to QR
    await query(
      'UPDATE class_sessions SET attendance_mode = "QR" WHERE id = ?',
      [sessionId]
    );

    const expiresAt = new Date(Date.now() + validitySeconds * 1000).toISOString();

    res.json({
      success: true,
      data: {
        rawToken,
        expiresInSeconds: validitySeconds,
        expiresAt
      }
    });
  } catch (err) {
    next(err);
  }
};

const verifyQrToken = async (req, res, next) => {
  try {
    const { token } = req.body;
    const student = req.user.student;

    if (!student || !req.user.studentId) {
      return res.status(403).json({
        success: false,
        message: 'Only authenticated students can verify QR attendance.'
      });
    }

    const studentId = req.user.studentId;
    const tokenHash = hashToken(token);

    // Find active, unexpired token
    const [qrRecord] = await query(
      `SELECT qt.*, cs.id as session_id, cs.subject_id, cs.section_id, cs.status as session_status,
              sub.name as subject_name, sub.code as subject_code
       FROM qr_tokens qt
       JOIN class_sessions cs ON qt.session_id = cs.id
       JOIN subjects sub ON cs.subject_id = sub.id
       WHERE qt.token_hash = ? AND qt.is_active = 1 AND qt.expires_at > NOW()`,
      [tokenHash]
    );

    if (!qrRecord) {
      return res.status(400).json({
        success: false,
        message: 'QR Code has expired or is invalid. Please scan the newly refreshed QR code.'
      });
    }

    if (qrRecord.session_status !== 'IN_PROGRESS') {
      return res.status(400).json({
        success: false,
        message: 'This attendance session is no longer active.'
      });
    }

    // Verify enrollment in subject and section
    const [enrollment] = await query(
      `SELECT id FROM enrollments 
       WHERE student_id = ? AND subject_id = ? AND section_id = ? AND status = 'ACTIVE'`,
      [studentId, qrRecord.subject_id, qrRecord.section_id]
    );

    if (!enrollment) {
      return res.status(403).json({
        success: false,
        message: 'You are not enrolled in this course or section.'
      });
    }

    // Check for duplicate submission
    const [existingRecord] = await query(
      'SELECT id, status FROM attendance_records WHERE session_id = ? AND student_id = ?',
      [qrRecord.session_id, studentId]
    );

    if (existingRecord && existingRecord.status !== 'UNMARKED') {
      return res.status(400).json({
        success: false,
        message: 'You have already submitted your attendance for this class session.'
      });
    }

    // Insert provisional QR attendance
    await query(
      `INSERT INTO attendance_records 
       (session_id, student_id, status, marked_mode, remarks)
       VALUES (?, ?, 'PRESENT', 'QR', 'Provisional QR Scan')
       ON DUPLICATE KEY UPDATE 
         status = 'PRESENT',
         marked_mode = 'QR',
         remarks = 'Provisional QR Scan',
         marked_at = NOW()`,
      [qrRecord.session_id, studentId]
    );

    await logAudit({
      userId: req.user.id,
      action: 'QR_ATTENDANCE_SCAN',
      entity: 'attendance_records',
      entityId: qrRecord.session_id,
      newValues: { studentRoll: student.roll_number, subjectCode: qrRecord.subject_code },
      ipAddress: req.ip
    });

    res.json({
      success: true,
      message: `Attendance marked successfully for ${qrRecord.subject_code} - ${qrRecord.subject_name}!`,
      data: {
        subjectCode: qrRecord.subject_code,
        subjectName: qrRecord.subject_name,
        markedAt: new Date().toISOString(),
        status: 'PRESENT'
      }
    });
  } catch (err) {
    next(err);
  }
};

const getLiveSubmissions = async (req, res, next) => {
  try {
    const { sessionId } = req.params;

    const submissions = await query(
      `SELECT ar.id, ar.status, ar.marked_mode, ar.marked_at,
              s.id as student_id, s.roll_number, s.admission_number, s.first_name, s.last_name
       FROM attendance_records ar
       JOIN students s ON ar.student_id = s.id
       WHERE ar.session_id = ? AND ar.status != 'UNMARKED'
       ORDER BY ar.marked_at DESC`,
      [sessionId]
    );

    res.json({
      success: true,
      data: submissions,
      totalScanned: submissions.length
    });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  generateSchema,
  verifySchema,
  generateQrToken,
  verifyQrToken,
  getLiveSubmissions
};

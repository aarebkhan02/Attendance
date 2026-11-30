const { z } = require('zod');
const { query } = require('../config/db');
const { logAudit } = require('../utils/audit');

const leaveSchema = z.object({
  fromDate: z.string().min(10, 'From date is required'),
  toDate: z.string().min(10, 'To date is required'),
  reason: z.string().min(5, 'Reason must be at least 5 characters')
});

const getLeaves = async (req, res, next) => {
  try {
    const user = req.user;
    let sql = `
      SELECT lr.*,
             s.roll_number, s.first_name, s.last_name,
             d.name as department_name, sec.name as section_name,
             u.email as student_email,
             reviewer.email as reviewer_email
      FROM leave_requests lr
      JOIN students s ON lr.student_id = s.id
      JOIN users u ON s.user_id = u.id
      LEFT JOIN departments d ON s.department_id = d.id
      LEFT JOIN sections sec ON s.current_section_id = sec.id
      LEFT JOIN users reviewer ON lr.reviewed_by = reviewer.id
    `;
    const params = [];

    if (user.role === 'student') {
      sql += ' WHERE lr.student_id = ?';
      params.push(user.studentId);
    }

    sql += ' ORDER BY lr.created_at DESC';

    const rows = await query(sql, params);
    res.json({ success: true, data: rows });
  } catch (err) {
    next(err);
  }
};

const createLeave = async (req, res, next) => {
  try {
    const student = req.user.student;
    if (!student || !req.user.studentId) {
      return res.status(403).json({ success: false, message: 'Only students can submit leave requests' });
    }

    const { fromDate, toDate, reason } = req.body;

    const result = await query(
      `INSERT INTO leave_requests (student_id, from_date, to_date, reason, status)
       VALUES (?, ?, ?, ?, 'PENDING')`,
      [req.user.studentId, fromDate, toDate, reason]
    );

    // Notify administrators
    const admins = await query('SELECT id FROM users WHERE role = "admin" AND is_active = 1');
    for (const a of admins) {
      await query(
        `INSERT INTO notifications (user_id, title, message, type, link)
         VALUES (?, 'New Leave Request', ?, 'INFO', '/admin/leaves')`,
        [a.id, `Student ${student.first_name} ${student.last_name} (${student.roll_number}) submitted a leave request.`]
      );
    }

    res.status(201).json({
      success: true,
      message: 'Leave request submitted successfully',
      data: { id: result.insertId }
    });
  } catch (err) {
    next(err);
  }
};

const reviewLeave = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { status, comments } = req.body; // status: APPROVED or REJECTED
    const userId = req.user.id;

    if (!['APPROVED', 'REJECTED'].includes(status)) {
      return res.status(400).json({ success: false, message: 'Status must be APPROVED or REJECTED' });
    }

    const [leave] = await query(
      `SELECT lr.*, s.user_id, s.first_name, s.last_name
       FROM leave_requests lr
       JOIN students s ON lr.student_id = s.id
       WHERE lr.id = ?`,
      [id]
    );

    if (!leave) {
      return res.status(404).json({ success: false, message: 'Leave request not found' });
    }

    await query(
      `UPDATE leave_requests
       SET status = ?, comments = ?, reviewed_by = ?, reviewed_at = NOW()
       WHERE id = ?`,
      [status, comments || null, userId, id]
    );

    // Notify student
    await query(
      `INSERT INTO notifications (user_id, title, message, type, link)
       VALUES (?, ?, ?, ?, '/student/leaves')`,
      [
        leave.user_id,
        `Leave Request ${status}`,
        `Your leave request for ${leave.from_date} to ${leave.to_date} was ${status.toLowerCase()}.${comments ? ' Remarks: ' + comments : ''}`,
        status === 'APPROVED' ? 'SUCCESS' : 'ALERT'
      ]
    );

    await logAudit({
      userId,
      action: 'REVIEW_LEAVE',
      entity: 'leave_requests',
      entityId: id,
      newValues: { status, comments },
      ipAddress: req.ip
    });

    res.json({
      success: true,
      message: `Leave request has been marked as ${status}`
    });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  leaveSchema,
  getLeaves,
  createLeave,
  reviewLeave
};

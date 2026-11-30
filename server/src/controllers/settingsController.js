const { query } = require('../config/db');
const { logAudit } = require('../utils/audit');

const getSettings = async (req, res, next) => {
  try {
    const settings = await query('SELECT * FROM attendance_settings');
    const settingsMap = {};
    settings.forEach((s) => {
      settingsMap[s.setting_key] = s.setting_value;
    });

    res.json({
      success: true,
      data: settings,
      map: settingsMap
    });
  } catch (err) {
    next(err);
  }
};

const updateSettings = async (req, res, next) => {
  try {
    const { settings } = req.body; // e.g. { minimum_attendance_percentage: '75', qr_token_validity_seconds: '45' }
    const userId = req.user.id;

    if (!settings || typeof settings !== 'object') {
      return res.status(400).json({ success: false, message: 'Settings object is required' });
    }

    for (const [key, value] of Object.entries(settings)) {
      await query(
        `INSERT INTO attendance_settings (setting_key, setting_value, updated_by)
         VALUES (?, ?, ?)
         ON DUPLICATE KEY UPDATE setting_value = VALUES(setting_value), updated_by = VALUES(updated_by)`,
        [key, String(value), userId]
      );
    }

    await logAudit({
      userId,
      action: 'UPDATE_SETTINGS',
      entity: 'attendance_settings',
      newValues: settings,
      ipAddress: req.ip
    });

    res.json({
      success: true,
      message: 'Attendance settings updated successfully'
    });
  } catch (err) {
    next(err);
  }
};

const getAuditLogs = async (req, res, next) => {
  try {
    const logs = await query(`
      SELECT al.*, u.email as user_email, u.role as user_role
      FROM audit_logs al
      LEFT JOIN users u ON al.user_id = u.id
      ORDER BY al.created_at DESC
      LIMIT 100
    `);
    res.json({ success: true, data: logs });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  getSettings,
  updateSettings,
  getAuditLogs
};

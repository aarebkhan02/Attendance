const { query } = require('../config/db');

/**
 * Log an administrative or important action to audit_logs
 */
const logAudit = async ({
  userId = null,
  action,
  entity,
  entityId = null,
  oldValues = null,
  newValues = null,
  reason = null,
  ipAddress = '127.0.0.1'
}) => {
  try {
    const sql = `
      INSERT INTO audit_logs 
      (user_id, action, entity, entity_id, old_values, new_values, reason, ip_address)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `;
    await query(sql, [
      userId,
      action,
      entity,
      entityId,
      oldValues ? JSON.stringify(oldValues) : null,
      newValues ? JSON.stringify(newValues) : null,
      reason,
      ipAddress
    ]);
  } catch (error) {
    console.error('[AuditLog] Failed to record audit log:', error.message);
  }
};

module.exports = {
  logAudit
};

const { query } = require('../config/db');

const getNotifications = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const rows = await query(
      'SELECT * FROM notifications WHERE user_id = ? ORDER BY created_at DESC LIMIT 50',
      [userId]
    );
    const [unread] = await query(
      'SELECT COUNT(*) as unread_count FROM notifications WHERE user_id = ? AND is_read = 0',
      [userId]
    );
    res.json({
      success: true,
      data: rows,
      unreadCount: unread?.unread_count || 0
    });
  } catch (err) {
    next(err);
  }
};

const markAsRead = async (req, res, next) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;

    if (id === 'all') {
      await query('UPDATE notifications SET is_read = 1 WHERE user_id = ?', [userId]);
    } else {
      await query('UPDATE notifications SET is_read = 1 WHERE id = ? AND user_id = ?', [id, userId]);
    }

    res.json({ success: true, message: 'Notification marked as read' });
  } catch (err) {
    next(err);
  }
};

const broadcastNotification = async (req, res, next) => {
  try {
    const { title, message, type = 'INFO', targetRole } = req.body;

    let targetUsers = [];
    if (targetRole) {
      targetUsers = await query('SELECT id FROM users WHERE role = ? AND is_active = 1', [targetRole]);
    } else {
      targetUsers = await query('SELECT id FROM users WHERE is_active = 1');
    }

    for (const u of targetUsers) {
      await query(
        'INSERT INTO notifications (user_id, title, message, type) VALUES (?, ?, ?, ?)',
        [u.id, title, message, type]
      );
    }

    res.json({
      success: true,
      message: `Notification sent to ${targetUsers.length} users`
    });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  getNotifications,
  markAsRead,
  broadcastNotification
};

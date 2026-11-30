const express = require('express');
const router = express.Router();
const {
  getNotifications,
  markAsRead,
  broadcastNotification
} = require('../controllers/notificationController');
const { authenticate } = require('../middleware/auth');
const { authorize } = require('../middleware/rbac');

router.use(authenticate);

router.get('/', getNotifications);
router.patch('/:id/read', markAsRead);
router.post('/broadcast', authorize('admin'), broadcastNotification);

module.exports = router;

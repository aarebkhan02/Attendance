const express = require('express');
const router = express.Router();
const {
  getSettings,
  updateSettings,
  getAuditLogs
} = require('../controllers/settingsController');
const { authenticate } = require('../middleware/auth');
const { authorize } = require('../middleware/rbac');

router.use(authenticate);

router.get('/', getSettings);
router.put('/', authorize('admin'), updateSettings);
router.get('/audit-logs', authorize('admin'), getAuditLogs);

module.exports = router;

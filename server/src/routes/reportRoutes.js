const express = require('express');
const router = express.Router();
const {
  getAttendanceReport,
  getDefaultersReport,
  exportAttendanceExcel
} = require('../controllers/reportController');
const { authenticate } = require('../middleware/auth');
const { authorize } = require('../middleware/rbac');

router.use(authenticate);

router.get('/attendance', authorize('admin', 'faculty'), getAttendanceReport);
router.get('/defaulters', authorize('admin', 'faculty'), getDefaultersReport);
router.get('/export/excel', authorize('admin', 'faculty'), exportAttendanceExcel);

module.exports = router;

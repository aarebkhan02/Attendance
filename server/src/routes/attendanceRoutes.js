const express = require('express');
const router = express.Router();
const {
  getAttendanceBySession,
  getAttendanceSheet,
  saveAttendanceByDate,
  submitManualAttendance,
  patchAttendanceRecord,
  finalizeAttendance,
  manualAttendanceSchema,
  attendanceSheetSchema,
  patchAttendanceSchema
} = require('../controllers/attendanceController');
const { authenticate } = require('../middleware/auth');
const { authorize } = require('../middleware/rbac');
const { validate } = require('../middleware/validate');

router.use(authenticate);

router.get('/sheet', authorize('admin', 'faculty'), getAttendanceSheet);
router.post('/sheet', authorize('admin', 'faculty'), validate(attendanceSheetSchema), saveAttendanceByDate);
router.get('/session/:id', authorize('admin', 'faculty'), getAttendanceBySession);
router.post('/manual', authorize('admin', 'faculty'), validate(manualAttendanceSchema), submitManualAttendance);
router.patch('/:id', authorize('admin', 'faculty'), validate(patchAttendanceSchema), patchAttendanceRecord);
router.post('/finalize', authorize('admin', 'faculty'), finalizeAttendance);

module.exports = router;

const express = require('express');
const router = express.Router();
const {
  getAttendanceBySession,
  getSectionStudentsForSession,
  addAttendanceRecords,
  submitManualAttendance,
  patchAttendanceRecord,
  finalizeAttendance,
  addAttendanceSchema,
  manualAttendanceSchema,
  patchAttendanceSchema
} = require('../controllers/attendanceController');
const { authenticate } = require('../middleware/auth');
const { authorize } = require('../middleware/rbac');
const { validate } = require('../middleware/validate');

router.use(authenticate);

router.get('/session/:id', authorize('admin', 'faculty'), getAttendanceBySession);
router.get('/session/:id/section-students', authorize('admin', 'faculty'), getSectionStudentsForSession);
router.post('/', authorize('admin', 'faculty'), validate(addAttendanceSchema), addAttendanceRecords);
router.post('/manual', authorize('admin', 'faculty'), validate(manualAttendanceSchema), submitManualAttendance);
router.patch('/:id', authorize('admin', 'faculty'), validate(patchAttendanceSchema), patchAttendanceRecord);
router.post('/finalize', authorize('admin', 'faculty'), finalizeAttendance);

module.exports = router;

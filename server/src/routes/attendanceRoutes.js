const express = require('express');
const router = express.Router();
const {
  getAttendanceBySession,
  getManualClassStudents,
  saveManualClassAttendance,
  submitManualAttendance,
  patchAttendanceRecord,
  finalizeAttendance,
  manualAttendanceSchema,
  manualClassAttendanceSchema,
  patchAttendanceSchema
} = require('../controllers/attendanceController');
const { authenticate } = require('../middleware/auth');
const { authorize } = require('../middleware/rbac');
const { validate } = require('../middleware/validate');

router.use(authenticate);

router.get('/manual/students', authorize('admin', 'faculty'), getManualClassStudents);
router.post('/manual/mark', authorize('admin', 'faculty'), validate(manualClassAttendanceSchema), saveManualClassAttendance);
router.get('/session/:id', authorize('admin', 'faculty'), getAttendanceBySession);
router.post('/manual', authorize('admin', 'faculty'), validate(manualAttendanceSchema), submitManualAttendance);
router.patch('/:id', authorize('admin', 'faculty'), validate(patchAttendanceSchema), patchAttendanceRecord);
router.post('/finalize', authorize('admin', 'faculty'), finalizeAttendance);

module.exports = router;

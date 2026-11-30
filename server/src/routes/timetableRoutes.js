const express = require('express');
const router = express.Router();
const {
  getTimetable,
  getTodayTimetable,
  createTimetableEntry,
  deleteTimetableEntry
} = require('../controllers/timetableController');
const { authenticate } = require('../middleware/auth');
const { authorize } = require('../middleware/rbac');

router.use(authenticate);

router.get('/', getTimetable);
router.get('/today', getTodayTimetable);
router.post('/', authorize('admin'), createTimetableEntry);
router.delete('/:id', authorize('admin'), deleteTimetableEntry);

module.exports = router;

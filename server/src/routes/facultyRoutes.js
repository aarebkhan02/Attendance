const express = require('express');
const router = express.Router();
const {
  getFaculty,
  getFacultyById,
  createFaculty,
  updateFaculty,
  getMyAssignments,
  facultySchema
} = require('../controllers/facultyController');
const { authenticate } = require('../middleware/auth');
const { authorize } = require('../middleware/rbac');
const { validate } = require('../middleware/validate');

router.use(authenticate);

router.get('/', authorize('admin', 'faculty'), getFaculty);
router.get('/my/assignments', authorize('faculty'), getMyAssignments);
router.get('/:id', authorize('admin', 'faculty'), getFacultyById);
router.post('/', authorize('admin'), validate(facultySchema), createFaculty);
router.put('/:id', authorize('admin'), updateFaculty);

module.exports = router;

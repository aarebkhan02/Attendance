const express = require('express');
const router = express.Router();
const {
  getStudents,
  getStudentById,
  createStudent,
  updateStudent,
  deleteStudent,
  importStudents,
  studentSchema
} = require('../controllers/studentController');
const { authenticate } = require('../middleware/auth');
const { authorize } = require('../middleware/rbac');
const { validate } = require('../middleware/validate');

router.use(authenticate);

router.get('/', authorize('admin', 'faculty'), getStudents);
router.get('/:id', authorize('admin', 'faculty', 'student'), getStudentById);
router.post('/', authorize('admin'), validate(studentSchema), createStudent);
router.put('/:id', authorize('admin'), updateStudent);
router.delete('/:id', authorize('admin'), deleteStudent);
router.post('/import', authorize('admin'), importStudents);

module.exports = router;

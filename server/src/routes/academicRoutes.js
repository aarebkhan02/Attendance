const express = require('express');
const router = express.Router();
const {
  getDepartments,
  createDepartment,
  getCourses,
  createCourse,
  getAcademicYears,
  createAcademicYear,
  getSemesters,
  createSemester,
  getSections,
  createSection,
  getSubjects,
  createSubject,
  getFacultyAssignments,
  createFacultyAssignment,
  getClassrooms,
  createClassroom
} = require('../controllers/academicController');
const { authenticate } = require('../middleware/auth');
const { authorize } = require('../middleware/rbac');

router.use(authenticate);

// Publicly accessible to authenticated users for dropdowns
router.get('/departments', getDepartments);
router.post('/departments', authorize('admin'), createDepartment);

router.get('/courses', getCourses);
router.post('/courses', authorize('admin'), createCourse);

router.get('/academic-years', getAcademicYears);
router.post('/academic-years', authorize('admin'), createAcademicYear);

router.get('/semesters', getSemesters);
router.post('/semesters', authorize('admin'), createSemester);

router.get('/sections', getSections);
router.post('/sections', authorize('admin'), createSection);

router.get('/subjects', getSubjects);
router.post('/subjects', authorize('admin'), createSubject);

router.get('/faculty-assignments', getFacultyAssignments);
router.post('/faculty-assignments', authorize('admin'), createFacultyAssignment);

router.get('/classrooms', getClassrooms);
router.post('/classrooms', authorize('admin'), createClassroom);

module.exports = router;

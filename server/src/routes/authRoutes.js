const express = require('express');
const router = express.Router();
const {
  login,
  logout,
  getMe,
  changePassword,
  loginSchema,
  changePasswordSchema,
  studentRegisterSchema,
  registerStudent,
  getRegistrationOptions
} = require('../controllers/authController');
const { authenticate } = require('../middleware/auth');
const { validate } = require('../middleware/validate');
const { authLimiter } = require('../middleware/rateLimiter');

// Public endpoints
router.post('/login', authLimiter, validate(loginSchema), login);
router.post('/logout', logout);
router.get('/student-options', getRegistrationOptions);
router.post('/student/register', authLimiter, validate(studentRegisterSchema), registerStudent);
router.post('/register', authLimiter, validate(studentRegisterSchema), registerStudent);

// Authenticated endpoints
router.get('/me', authenticate, getMe);
router.put('/change-password', authenticate, validate(changePasswordSchema), changePassword);

module.exports = router;

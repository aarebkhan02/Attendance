const express = require('express');
const router = express.Router();
const {
  createSession,
  getSessions,
  getSessionById,
  updateSession,
  sessionSchema
} = require('../controllers/sessionController');
const { authenticate } = require('../middleware/auth');
const { authorize } = require('../middleware/rbac');
const { validate } = require('../middleware/validate');

router.use(authenticate);

router.post('/', authorize('admin', 'faculty'), validate(sessionSchema), createSession);
router.get('/', getSessions);
router.get('/:id', getSessionById);
router.patch('/:id', authorize('admin', 'faculty'), updateSession);

module.exports = router;

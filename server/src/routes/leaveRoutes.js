const express = require('express');
const router = express.Router();
const {
  getLeaves,
  createLeave,
  reviewLeave,
  leaveSchema
} = require('../controllers/leaveController');
const { authenticate } = require('../middleware/auth');
const { authorize } = require('../middleware/rbac');
const { validate } = require('../middleware/validate');

router.use(authenticate);

router.get('/', getLeaves);
router.post('/', authorize('student'), validate(leaveSchema), createLeave);
router.patch('/:id/review', authorize('admin', 'faculty'), reviewLeave);

module.exports = router;

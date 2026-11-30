const express = require('express');
const router = express.Router();
const {
  generateQrToken,
  verifyQrToken,
  getLiveSubmissions,
  generateSchema,
  verifySchema
} = require('../controllers/qrController');
const { authenticate } = require('../middleware/auth');
const { authorize } = require('../middleware/rbac');
const { validate } = require('../middleware/validate');
const { qrSubmissionLimiter } = require('../middleware/rateLimiter');

router.use(authenticate);

router.post('/generate', authorize('admin', 'faculty'), validate(generateSchema), generateQrToken);
router.post('/verify', authorize('student'), qrSubmissionLimiter, validate(verifySchema), verifyQrToken);
router.get('/live/:sessionId', authorize('admin', 'faculty'), getLiveSubmissions);

module.exports = router;

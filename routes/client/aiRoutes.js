const express = require('express');
const ctrl = require('../../controllers/client/aiController');
const { aiLimiter } = require('../../middleware/global/rateLimiter');
const { checkLimit } = require('../../middleware/client/checkLimit');
const planService = require('../../services/planService');

const router = express.Router();

const aiLimitResolver = async (req) => {
  const features = await planService.resolveFeatures(req.user?.plan || 'free');
  return features ? features.aiLimit : 100;
};

router.get('/conversations', ctrl.conversations);
router.get('/conversations/:id/messages', ctrl.messages);
router.post('/ask', aiLimiter, checkLimit('ai', { limitResolver: aiLimitResolver }), ctrl.ask);
router.delete('/conversations/:id', ctrl.remove);

module.exports = router;
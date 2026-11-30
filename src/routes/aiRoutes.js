const express = require('express');
const { rateLimit } = require('express-rate-limit');
const { authenticate } = require('../middleware/auth');
const { chat, history } = require('../controllers/aiController');

const router = express.Router();

router.use(authenticate);

const aiLimiter = rateLimit({
    windowMs: 10 * 60 * 1000,
    limit: 20,
    keyGenerator: req => req.user.id,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    message: {
        error: 'Too many AI requests. Please try again later.'
    }
});

router.get('/history', aiLimiter, history);
router.post('/chat', aiLimiter, chat);

module.exports = router;

const express = require('express');

const { authenticate } = require('../middleware/auth');
const {
    runExercise,
    getExercise,
    saveExerciseDraft,
    submitExercise
} = require('../controllers/exerciseController');

const router = express.Router();

router.use(authenticate);

router.get('/:id', getExercise);
router.put('/:id/draft', saveExerciseDraft);
const { rateLimit } = require('express-rate-limit');
const executionLimiter = rateLimit({windowMs:60000,limit:10,keyGenerator:req=>req.user.id,standardHeaders:'draft-8',legacyHeaders:false});
router.post('/:id/run', executionLimiter, runExercise);
router.post('/:id/submit', executionLimiter, submitExercise);

module.exports = router;

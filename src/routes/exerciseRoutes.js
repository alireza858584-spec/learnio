const express = require('express');

const { authenticate } = require('../middleware/auth');
const {
    getExercise,
    saveExerciseDraft,
    submitExercise
} = require('../controllers/exerciseController');

const router = express.Router();

router.use(authenticate);

router.get('/:id', getExercise);
router.put('/:id/draft', saveExerciseDraft);
router.post('/:id/submit', submitExercise);

module.exports = router;

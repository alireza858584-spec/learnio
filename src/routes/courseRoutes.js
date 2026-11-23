const express = require('express');

const { authenticate } = require('../middleware/auth');

const {
    getCourses,
    getCourse,
    enrollCourse,
    completeLesson
} = require('../controllers/courseController');

const router = express.Router();

router.use(authenticate);

router.get('/', getCourses);
router.get('/:id', getCourse);
router.post('/:id/enroll', enrollCourse);
router.post('/:id/lessons/:lessonId/complete', completeLesson);

module.exports = router;
const db = require('../database');
const {getCourseProgress}=require('../services/courseProgress');
const {syncAchievements}=require('../services/learningAchievements');

function requireStudent(req, res) {
    if (req.user.role !== 'student') {
        res.status(403).json({
            error: 'Only students can perform this action.'
        });
        return false;
    }

    return true;
}

function getCourses(req, res, next) {
    try {
        const courses = db.prepare(`
            SELECT
                c.id,
                c.title,
                c.title_fa,
                c.slug,
                c.description,
                c.description_fa,
                c.language,
                c.difficulty,

                COUNT(DISTINCT l.id) AS totalLessons,

                COUNT(DISTINCT CASE
                    WHEN lp.completed_at IS NOT NULL THEN l.id
                END) AS completedLessons,

                CASE
                    WHEN ce.user_id IS NULL THEN 0
                    ELSE 1
                END AS isEnrolled

            FROM courses c

            LEFT JOIN lessons l
                ON l.course_id = c.id

            LEFT JOIN user_lesson_progress lp
                ON lp.lesson_id = l.id
                AND lp.user_id = ?

            LEFT JOIN course_enrollments ce
                ON ce.course_id = c.id
                AND ce.user_id = ?

            WHERE c.is_published = 1

            GROUP BY c.id

            ORDER BY c.created_at DESC, c.title ASC
        `).all(req.user.id, req.user.id);

        const q = typeof req.query.q === 'string' ? req.query.q.trim().toLowerCase().slice(0,100) : '';
        const difficulty = req.query.difficulty;
        const language = req.query.language;
        const result = courses.filter(c=>(!q || (c.title+' '+c.description).toLowerCase().includes(q)) && (!difficulty || c.difficulty===difficulty) && (!language || c.language===language)).map(course => {
            const total = Number(course.totalLessons) || 0;
            const completed = Number(course.completedLessons) || 0;

            return {
                ...course,
                totalLessons: total,
                completedLessons: completed,
                isEnrolled: Boolean(course.isEnrolled),
                ...getCourseProgress(db,req.user.id,course.id)
            };
        });

        res.json({ courses: result });
    } catch (error) {
        next(error);
    }
}

function getCourse(req, res, next) {
    try {
        const course = db.prepare(`
            SELECT
                id,
                title,
                title_fa,
                slug,
                description,
                description_fa,
                language,
                difficulty
            FROM courses
            WHERE id = ?
              AND is_published = 1
        `).get(req.params.id);

        if (!course) {
            return res.status(404).json({
                error: 'Course not found.'
            });
        }

        const enrollment = db.prepare(`
            SELECT enrolled_at
            FROM course_enrollments
            WHERE user_id = ?
              AND course_id = ?
        `).get(req.user.id, course.id);

        const lessons = db.prepare(`
            SELECT
                l.id,
                l.title,
                l.title_fa,
                l.content,
                l.content_fa,
                l.position,

                CASE
                    WHEN lp.completed_at IS NULL THEN 0
                    ELSE 1
                END AS isCompleted,

                lp.completed_at AS completedAt,

                (
                    SELECT COUNT(*)
                    FROM exercises e
                    WHERE e.lesson_id = l.id
                      AND e.is_published = 1
                ) AS exerciseCount

            FROM lessons l

            LEFT JOIN user_lesson_progress lp
                ON lp.lesson_id = l.id
                AND lp.user_id = ?

            WHERE l.course_id = ?

            ORDER BY l.position ASC, l.created_at ASC
        `).all(req.user.id, course.id);

        const getLessonExercises = db.prepare(`
            SELECT
                id,
                title,
                description,
                language,
                activity_type,
                xp_reward
            FROM exercises
            WHERE lesson_id = ?
              AND is_published = 1
            ORDER BY CASE WHEN activity_type IN ('code','project') THEN 0 ELSE 1 END, created_at ASC, id ASC
        `);

        const completedLessons = lessons.filter(
            lesson => Boolean(lesson.isCompleted)
        ).length;

        res.json({
            course: {
                ...course,
                isEnrolled: Boolean(enrollment),
                enrolledAt: enrollment?.enrolled_at || null,
                totalLessons: lessons.length,
                completedLessons,
                ...getCourseProgress(db,req.user.id,course.id),
                lessons: lessons.map(lesson => {
                    const exercises = getLessonExercises.all(lesson.id).map(
                        exercise => ({
                            ...exercise,
                            xp_reward: Number(exercise.xp_reward) || 0
                        })
                    );

                    return {
                        ...lesson,
                        isCompleted: Boolean(lesson.isCompleted),
                        exerciseCount: exercises.length,
                        exercises
                    };
                })
            }
        });
    } catch (error) {
        next(error);
    }
}

function enrollCourse(req, res, next) {
    try {
        if (!requireStudent(req, res)) return;

        const course = db.prepare(`
            SELECT id
            FROM courses
            WHERE id = ?
              AND is_published = 1
        `).get(req.params.id);

        if (!course) {
            return res.status(404).json({
                error: 'Course not found.'
            });
        }

        const result = db.prepare(`
            INSERT OR IGNORE INTO course_enrollments (
                user_id,
                course_id
            )
            VALUES (?, ?)
        `).run(req.user.id, course.id);

        res.status(result.changes > 0 ? 201 : 200).json({
            message: result.changes > 0
                ? 'Successfully enrolled in the course.'
                : 'You are already enrolled in this course.',
            isEnrolled: true
        });
    } catch (error) {
        next(error);
    }
}

function completeLesson(req, res, next) {
    try {
        if (!requireStudent(req, res)) return;

        const courseId = req.params.id;
        const lessonId = req.params.lessonId;

        const enrollment = db.prepare(`
            SELECT 1
            FROM course_enrollments
            WHERE user_id = ?
              AND course_id = ?
              AND EXISTS(SELECT 1 FROM courses c WHERE c.id=course_enrollments.course_id AND c.is_published=1)
        `).get(req.user.id, courseId);

        if (!enrollment) {
            return res.status(403).json({
                error: 'Enroll in this course before completing lessons.'
            });
        }

        const lesson = db.prepare(`
            SELECT id
            FROM lessons
            WHERE id = ?
              AND course_id = ?
        `).get(lessonId, courseId);

        if (!lesson) {
            return res.status(404).json({
                error: 'Lesson not found in this course.'
            });
        }

        db.prepare(`
            INSERT OR IGNORE INTO user_lesson_progress (
                user_id,
                lesson_id
            )
            VALUES (?, ?)
        `).run(req.user.id, lessonId);

        const progress = db.prepare(`
            SELECT completed_at
            FROM user_lesson_progress
            WHERE user_id = ?
              AND lesson_id = ?
        `).get(req.user.id, lessonId);

        syncAchievements(db,req.user.id);

        const counts = db.prepare(`
            SELECT
                COUNT(*) AS totalLessons,
                COUNT(lp.lesson_id) AS completedLessons
            FROM lessons l
            LEFT JOIN user_lesson_progress lp
                ON lp.lesson_id = l.id
                AND lp.user_id = ?
            WHERE l.course_id = ?
        `).get(req.user.id, courseId);

        const total = Number(counts.totalLessons) || 0;
        const completed = Number(counts.completedLessons) || 0;

        res.json({
            message: 'Lesson marked as completed.',
            lessonId,
            completedAt: progress.completed_at,
            progress: {
                totalLessons: total,
                completedLessons: completed,
                ...getCourseProgress(db,req.user.id,courseId)
            }
        });
    } catch (error) {
        next(error);
    }
}

module.exports = {
    getCourses,
    getCourse,
    enrollCourse,
    completeLesson
};
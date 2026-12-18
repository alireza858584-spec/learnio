const db = require('../database');
const {getCourseProgress}=require('../services/courseProgress');
const {levelProgress,activeBoost}=require('../services/levels');

function getDashboard(req, res, next) {
    try {
        const user = db.prepare(`
            SELECT id, name, xp, level, lifetime_xp
            FROM users
            WHERE id = ?
        `).get(req.user.id);

        if (!user) {
            return res.status(404).json({
                error: 'User not found'
            });
        }

        const courseRows = db.prepare(`
            SELECT
                c.id,
                c.title,
                c.language,
                c.difficulty,

                (
                    SELECT COUNT(*)
                    FROM lessons l
                    WHERE l.course_id = c.id
                ) AS total_lessons,

                (
                    SELECT COUNT(*)
                    FROM lessons l
                    INNER JOIN user_lesson_progress lp
                        ON lp.lesson_id = l.id
                        AND lp.user_id = ?
                    WHERE l.course_id = c.id
                ) AS completed_lessons,

                EXISTS(
                    SELECT 1
                    FROM course_enrollments ce
                    WHERE ce.course_id = c.id
                        AND ce.user_id = ?
                ) AS enrolled

            FROM courses c
            WHERE c.is_published = 1
            ORDER BY c.created_at DESC, c.title ASC
        `).all(
            req.user.id,
            req.user.id
        );

        const courses = courseRows.map(course => {
            const totalLessons = Number(course.total_lessons) || 0;
            const completedLessons = Number(course.completed_lessons) || 0;
            const progress = getCourseProgress(db,req.user.id,course.id);
            return {id:course.id,title:course.title,language:course.language,difficulty:course.difficulty,
                totalLessons,completedLessons,enrolled:Boolean(course.enrolled),...progress};
        });

        const exerciseStats = db.prepare(`
            SELECT
                COUNT(DISTINCT CASE
                    WHEN p.completed_at IS NOT NULL THEN p.exercise_id
                END) AS completed_exercises,
                COALESCE(SUM(p.attempts), 0) AS total_attempts
            FROM user_exercise_progress p
            INNER JOIN exercises e
                ON e.id = p.exercise_id
                AND e.is_published = 1
            INNER JOIN courses c
                ON c.id = e.course_id
                AND c.is_published = 1
            WHERE p.user_id = ?
        `).get(req.user.id);

        const totalExercises = db.prepare(`
            SELECT COUNT(*) AS total
            FROM exercises e
            INNER JOIN courses c ON c.id = e.course_id
            WHERE e.is_published = 1
                AND c.is_published = 1
        `).get().total;

        const recentActivity = db.prepare(`
            SELECT
                e.title AS exerciseTitle,
                c.title AS courseTitle,
                s.status,
                s.tests_passed AS testsPassed,
                s.total_tests AS totalTests,
                s.xp_awarded AS xpAwarded,
                s.created_at AS createdAt
            FROM exercise_submissions s
            INNER JOIN exercises e ON e.id = s.exercise_id
            INNER JOIN courses c ON c.id = e.course_id
            WHERE s.user_id = ?
            ORDER BY s.created_at DESC
            LIMIT 8
        `).all(req.user.id);

        const stats = {
            xp: Number(user.xp) || 0,
            level: Number(user.level) || 1,
            lifetimeXp: Number(user.lifetime_xp) || 0,
            levelProgress: levelProgress(Number(user.lifetime_xp) || 0),
            boost: activeBoost(db, req.user.id),
            completedExercises:
                Number(exerciseStats.completed_exercises) || 0,
            totalExercises: Number(totalExercises) || 0,
            totalAttempts: Number(exerciseStats.total_attempts) || 0,
            totalCourses: courses.length,
            coursesInProgress: courses.filter(
                course => course.status === 'in_progress'
            ).length,
            coursesCompleted: courses.filter(
                course => course.status === 'completed'
            ).length
        };

        return res.json({
            user: {
                id: user.id,
                name: user.name,
                xp: stats.xp,
                level: stats.level,
                lifetime_xp: stats.lifetimeXp
            },
            stats,
            courses,
            recentActivity
        });
    } catch (error) {
        next(error);
    }
}

module.exports = { getDashboard };
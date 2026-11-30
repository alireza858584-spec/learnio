// A course exercise is a published, non-project activity attached to one of its lessons.
// Standalone Practice Lab activities remain in the global practice statistics.
function getCourseProgress(db, userId, courseId) {
    const row = db.prepare(`
        SELECT COUNT(*) AS totalExercises,
            COUNT(p.completed_at) AS completedExercises,
            COUNT(CASE WHEN COALESCE(p.attempts,0)>0 THEN 1 END) AS attemptedExercises
        FROM exercises e
        JOIN lessons l ON l.id=e.lesson_id AND l.course_id=e.course_id
        LEFT JOIN user_exercise_progress p ON p.exercise_id=e.id AND p.user_id=?
        WHERE e.course_id=? AND e.is_published=1 AND e.activity_type<>'project'
    `).get(userId, courseId);
    const {totalExercises,completedExercises,attemptedExercises}=row;
    return {...row,progressPercent:totalExercises?Math.floor(100*completedExercises/totalExercises):0,
        status:totalExercises>0&&completedExercises===totalExercises?'completed':(completedExercises>0||attemptedExercises>0?'in_progress':'not_started')};
}
module.exports={getCourseProgress};

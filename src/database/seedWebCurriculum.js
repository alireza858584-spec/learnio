// Seed JavaScript, Java and SQL foundation courses with lessons and graded quiz activities.
// Idempotent: stable IDs and title checks prevent duplicates. Existing data is never overwritten.
const curriculum = require('./webCurriculum.json');

function seedWebCurriculum(db) {
    return db.transaction(() => {
        let addedCourses = 0;
        let addedLessons = 0;
        let addedExercises = 0;

        const findCourse = db.prepare('SELECT id, slug FROM courses WHERE id = ? OR slug = ?');
        const insertCourse = db.prepare(`INSERT OR IGNORE INTO courses (id, title, slug, description, language, difficulty, is_published) VALUES (?, ?, ?, ?, ?, ?, 1)`);
        const insertLesson = db.prepare('INSERT OR IGNORE INTO lessons (id, course_id, title, content, position) VALUES (?, ?, ?, ?, ?)');
        const findExercise = db.prepare('SELECT 1 FROM exercises WHERE id = ? OR (course_id = ? AND lower(trim(title)) = lower(trim(?)))');
        const insertExercise = db.prepare(`INSERT INTO exercises (id, course_id, lesson_id, title, description, language, xp_reward, is_published, activity_type) VALUES (?, ?, ?, ?, ?, ?, ?, 1, ?)`);
        const insertQuestion = db.prepare('INSERT INTO exercise_questions (exercise_id, options_json, answer_json) VALUES (?, ?, ?)');

        for (const course of curriculum.courses) {
            const existing = findCourse.all(course.id, course.slug);
            // Skip a course if an unrelated row already uses its ID or slug.
            if (existing.some(row => row.id !== course.id || row.slug !== course.slug)) continue;
            if (!existing.length) {
                insertCourse.run(course.id, course.title, course.slug, course.description, course.language, course.difficulty);
                addedCourses++;
            }
            for (const [index, lesson] of course.lessons.entries()) {
                const lessonId = `learnio-${course.language}-lesson-${lesson.slug}`;
                const lessonResult = insertLesson.run(lessonId, course.id, lesson.title, lesson.content, index + 1);
                if (lessonResult.changes) addedLessons++;
                const exerciseId = `learnio-${course.language}-exercise-${lesson.slug}`;
                const item = lesson.exercise;
                if (findExercise.get(exerciseId, course.id, item.title)) continue;
                insertExercise.run(exerciseId, course.id, lessonId, item.title, item.description, course.language, item.xpReward, item.type);
                insertQuestion.run(exerciseId, JSON.stringify(item.options || []), JSON.stringify(item.answer));
                addedExercises++;
            }
        }

        return { addedCourses, addedLessons, addedExercises };
    })();
}

module.exports = { seedWebCurriculum };

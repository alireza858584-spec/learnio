// Seed JavaScript, Java and SQL foundation courses with lessons, graded quiz activities and code exercises.
// Idempotent: stable IDs and title checks prevent duplicates. Existing data is never overwritten.
const curriculum = require('./webCurriculum.json');
const codeExercises = require('./webCodeExercises.json');

function seedWebCurriculum(db) {
    return db.transaction(() => {
        let addedCourses = 0;
        let addedLessons = 0;
        let addedExercises = 0;

        const findCourse = db.prepare('SELECT id, slug FROM courses WHERE id = ? OR slug = ?');
        const insertCourse = db.prepare(`INSERT OR IGNORE INTO courses (id, title, slug, description, language, difficulty, is_published) VALUES (?, ?, ?, ?, ?, ?, 1)`);
        const insertLesson = db.prepare('INSERT OR IGNORE INTO lessons (id, course_id, title, content, position) VALUES (?, ?, ?, ?, ?)');
        const findExercise = db.prepare('SELECT 1 FROM exercises WHERE id = ? OR (course_id = ? AND lower(trim(title)) = lower(trim(?)))');
        const insertExercise = db.prepare(`INSERT INTO exercises (id, course_id, lesson_id, title, description, language, function_name, starter_code, xp_reward, is_published, activity_type) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?)`);
        const insertQuestion = db.prepare('INSERT INTO exercise_questions (exercise_id, options_json, answer_json) VALUES (?, ?, ?)');
        const insertCase = db.prepare('INSERT INTO exercise_test_cases (id, exercise_id, input_json, expected_json, is_hidden, position) VALUES (?, ?, ?, ?, ?, ?)');
        const findLesson = db.prepare('SELECT 1 FROM lessons WHERE id = ? AND course_id = ?');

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
                if (!findExercise.get(exerciseId, course.id, item.title)) {
                    insertExercise.run(exerciseId, course.id, lessonId, item.title, item.description, course.language, null, '', item.xpReward, item.type);
                    insertQuestion.run(exerciseId, JSON.stringify(item.options || []), JSON.stringify(item.answer));
                    addedExercises++;
                }
                const code = codeExercises[course.language] && codeExercises[course.language][lesson.slug];
                if (code && findLesson.get(lessonId, course.id)) {
                    const codeId = `learnio-${course.language}-code-${lesson.slug}`;
                    if (!findExercise.get(codeId, course.id, code.title)) {
                        insertExercise.run(codeId, course.id, lessonId, code.title, code.description, course.language, code.functionName || null, code.starterCode || '', code.xpReward, 'code');
                        code.cases.forEach((testCase, caseIndex) => insertCase.run(
                            `${codeId}-case-${caseIndex + 1}`,
                            codeId,
                            JSON.stringify(testCase.args),
                            JSON.stringify(testCase.expected),
                            Number(testCase.hidden),
                            caseIndex + 1
                        ));
                        addedExercises++;
                    }
                }
            }
        }

        return { addedCourses, addedLessons, addedExercises };
    })();
}

module.exports = { seedWebCurriculum };

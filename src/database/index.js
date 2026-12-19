const Database = require('better-sqlite3');
const fs = require('fs');
const path = require('path');

const dbPath = path.resolve(
    process.env.DATABASE_PATH || './data/learnio.db'
);

fs.mkdirSync(path.dirname(dbPath), { recursive: true });

const db = new Database(dbPath);

db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');
db.pragma('busy_timeout = 5000');

db.exec(`
    CREATE TABLE IF NOT EXISTS ai_chat_messages (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id TEXT NOT NULL,
        role TEXT NOT NULL CHECK(role IN ('user', 'assistant')),
        content TEXT NOT NULL,
        created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE INDEX IF NOT EXISTS idx_ai_chat_user_id
    ON ai_chat_messages(user_id, id);
`);

db.exec(`
    CREATE TABLE IF NOT EXISTS users (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        email TEXT NOT NULL COLLATE NOCASE UNIQUE,
        password_hash TEXT NOT NULL,
        role TEXT NOT NULL DEFAULT 'student'
            CHECK(role IN ('student', 'instructor', 'admin')),
        xp INTEGER NOT NULL DEFAULT 0,
        level INTEGER NOT NULL DEFAULT 1,
        created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    CREATE INDEX IF NOT EXISTS idx_users_email
    ON users(email);

    CREATE TABLE IF NOT EXISTS courses (
        id TEXT PRIMARY KEY,
        title TEXT NOT NULL,
        slug TEXT NOT NULL UNIQUE,
        description TEXT NOT NULL DEFAULT '',
        language TEXT NOT NULL DEFAULT 'python',
        difficulty TEXT NOT NULL DEFAULT 'beginner'
            CHECK(difficulty IN ('beginner', 'intermediate', 'advanced')),
        is_published INTEGER NOT NULL DEFAULT 0
            CHECK(is_published IN (0, 1)),
        created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS lessons (
        id TEXT PRIMARY KEY,
        course_id TEXT NOT NULL,
        title TEXT NOT NULL,
        content TEXT NOT NULL DEFAULT '',
        position INTEGER NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,

        FOREIGN KEY(course_id)
            REFERENCES courses(id) ON DELETE CASCADE,

        UNIQUE(course_id, position)
    );

    CREATE TABLE IF NOT EXISTS exercises (
        id TEXT PRIMARY KEY,
        course_id TEXT NOT NULL,
        lesson_id TEXT,
        title TEXT NOT NULL,
        description TEXT NOT NULL,
        language TEXT NOT NULL DEFAULT 'python',
        function_name TEXT,
        starter_code TEXT NOT NULL DEFAULT '',
        xp_reward INTEGER NOT NULL DEFAULT 50
            CHECK(xp_reward BETWEEN 0 AND 10000),
        time_limit_ms INTEGER NOT NULL DEFAULT 3000
            CHECK(time_limit_ms BETWEEN 100 AND 10000),
        memory_limit_mb INTEGER NOT NULL DEFAULT 128
            CHECK(memory_limit_mb BETWEEN 32 AND 512),
        is_published INTEGER NOT NULL DEFAULT 0
            CHECK(is_published IN (0, 1)),
        created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,

        FOREIGN KEY(course_id)
            REFERENCES courses(id) ON DELETE CASCADE,

        FOREIGN KEY(lesson_id)
            REFERENCES lessons(id) ON DELETE SET NULL
    );

    CREATE TABLE IF NOT EXISTS exercise_test_cases (
        id TEXT PRIMARY KEY,
        exercise_id TEXT NOT NULL,
        input_json TEXT NOT NULL,
        expected_json TEXT NOT NULL,
        is_hidden INTEGER NOT NULL DEFAULT 0
            CHECK(is_hidden IN (0, 1)),
        position INTEGER NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,

        FOREIGN KEY(exercise_id)
            REFERENCES exercises(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS exercise_submissions (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL,
        exercise_id TEXT NOT NULL,
        source_code TEXT NOT NULL,
        status TEXT NOT NULL DEFAULT 'queued'
            CHECK(status IN (
                'queued',
                'running',
                'passed',
                'failed',
                'error',
                'timeout'
            )),
        stdout TEXT NOT NULL DEFAULT '',
        stderr TEXT NOT NULL DEFAULT '',
        tests_passed INTEGER NOT NULL DEFAULT 0,
        total_tests INTEGER NOT NULL DEFAULT 0,
        execution_ms INTEGER NOT NULL DEFAULT 0,
        xp_awarded INTEGER NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,

        FOREIGN KEY(user_id)
            REFERENCES users(id) ON DELETE CASCADE,

        FOREIGN KEY(exercise_id)
            REFERENCES exercises(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS user_exercise_progress (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL,
        exercise_id TEXT NOT NULL,
        attempts INTEGER NOT NULL DEFAULT 0,
        best_score INTEGER NOT NULL DEFAULT 0,
        completed_at TEXT,
        updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,

        FOREIGN KEY(user_id)
            REFERENCES users(id) ON DELETE CASCADE,

        FOREIGN KEY(exercise_id)
            REFERENCES exercises(id) ON DELETE CASCADE,

        UNIQUE(user_id, exercise_id)
    );

    CREATE TABLE IF NOT EXISTS user_exercise_drafts (
        user_id TEXT NOT NULL,
        exercise_id TEXT NOT NULL,
        source_code TEXT NOT NULL DEFAULT '',
        updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,

        PRIMARY KEY (user_id, exercise_id),

        FOREIGN KEY(user_id)
            REFERENCES users(id) ON DELETE CASCADE,

        FOREIGN KEY(exercise_id)
            REFERENCES exercises(id) ON DELETE CASCADE
    );

    CREATE INDEX IF NOT EXISTS idx_drafts_user
    ON user_exercise_drafts(user_id);

    CREATE INDEX IF NOT EXISTS idx_lessons_course
    ON lessons(course_id);

    CREATE INDEX IF NOT EXISTS idx_exercises_course
    ON exercises(course_id);

    CREATE INDEX IF NOT EXISTS idx_test_cases_exercise
    ON exercise_test_cases(exercise_id);

    CREATE INDEX IF NOT EXISTS idx_submissions_user
    ON exercise_submissions(user_id, created_at);

    CREATE INDEX IF NOT EXISTS idx_submissions_exercise
    ON exercise_submissions(exercise_id);

    CREATE INDEX IF NOT EXISTS idx_progress_user
    ON user_exercise_progress(user_id);
`);

db.exec(`
    CREATE TABLE IF NOT EXISTS course_enrollments (
        user_id TEXT NOT NULL,
        course_id TEXT NOT NULL,
        enrolled_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,

        PRIMARY KEY (user_id, course_id),

        FOREIGN KEY(user_id)
            REFERENCES users(id) ON DELETE CASCADE,

        FOREIGN KEY(course_id)
            REFERENCES courses(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS user_lesson_progress (
        user_id TEXT NOT NULL,
        lesson_id TEXT NOT NULL,
        completed_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,

        PRIMARY KEY (user_id, lesson_id),

        FOREIGN KEY(user_id)
            REFERENCES users(id) ON DELETE CASCADE,

        FOREIGN KEY(lesson_id)
            REFERENCES lessons(id) ON DELETE CASCADE
    );

    CREATE INDEX IF NOT EXISTS idx_enrollments_user
    ON course_enrollments(user_id);

    CREATE INDEX IF NOT EXISTS idx_enrollments_course
    ON course_enrollments(course_id);

    CREATE INDEX IF NOT EXISTS idx_lesson_progress_user
    ON user_lesson_progress(user_id);
`);
require('./migrations').migrate(db);

const seed = db.transaction(() => {
    db.prepare(`
        INSERT OR IGNORE INTO courses (
            id,
            title,
            slug,
            description,
            language,
            difficulty,
            is_published
        )
        VALUES (?, ?, ?, ?, ?, ?, 1)
    `).run(
        'course-python-fundamentals',
        'Python Fundamentals',
        'python-fundamentals',
        'Learn Python programming through practical exercises.',
        'python',
        'beginner'
    );

    if (!db.prepare('SELECT 1 FROM lessons WHERE course_id=? LIMIT 1').get('course-python-fundamentals')) {
        const insertLesson=db.prepare('INSERT OR IGNORE INTO lessons(id,course_id,title,content,position) VALUES (?,?,?,?,?)');
        const lessons=[
            ['introduction','Introduction to Python','Python executes instructions from top to bottom. Use print() to display a value.\n\nprint("Hello, Python!")'],
            ['variables','Variables','A variable names a value. Python determines the type from that value.\n\nname = "Ada"\nage = 20\nprint(name, age)'],
            ['operators','Operators','Use +, -, *, and / to perform arithmetic. Functions can return a computed result.\n\ndef add_numbers(a, b):\n    return a + b'],
            ['conditionals','Conditionals','Use if and else to select a branch depending on a Boolean expression.\n\nif age >= 18:\n    print("Adult")\nelse:\n    print("Minor")'],
            ['loops','Loops','Use a for loop to repeat work over values in an iterable.\n\nfor i in range(3):\n    print(i)']
        ];
        lessons.forEach(([slug,title,content],i)=>insertLesson.run('seed-lesson-'+slug,'course-python-fundamentals',title,content,i+1));
    }

    db.prepare(`
        INSERT OR IGNORE INTO exercises (
            id,
            course_id,
            title,
            description,
            language,
            function_name,
            starter_code,
            xp_reward,
            is_published
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1)
    `).run(
        'exercise-add-numbers',
        'course-python-fundamentals',
        'Calculate the Sum',
        'Write a function called add_numbers that returns the sum of two numbers.',
        'python',
        'add_numbers',
        'def add_numbers(a, b):\n    return a + b',
        50
    );

    const insertTest = db.prepare(`
        INSERT OR IGNORE INTO exercise_test_cases (
            id,
            exercise_id,
            input_json,
            expected_json,
            is_hidden,
            position
        )
        VALUES (?, ?, ?, ?, ?, ?)
    `);

    const cases = [
        ['case-add-001', '[2,3]', '5', 0, 1],
        ['case-add-002', '[10,15]', '25', 0, 2],
        ['case-add-003', '[-5,5]', '0', 1, 3],
        ['case-add-004', '[100,-40]', '60', 1, 4]
    ];

    for (const item of cases) {
        insertTest.run(
            item[0],
            'exercise-add-numbers',
            item[1],
            item[2],
            item[3],
            item[4]
        );
    }
});

seed();
require('./seedCourseExercises').seedCourseExercises(db);
require('./seedCurriculum').seedCurriculum(db);
require('./seedWebCurriculum').seedWebCurriculum(db);
require('./seedExtraCurriculum').seedExtraCurriculum(db);
require('./seedLessonCode').seedLessonCode(db);
require('./seedProjects').seedProjects(db);
require('./translationsFa').seedTranslations(db);

// Auto-seed demo accounts (idempotent) so Admin/Tutor always exist, even on fresh DBs.
const bcrypt = require('bcryptjs');
const { randomUUID } = require('node:crypto');
const demoAccounts = [
    { name: 'Learnio Admin', email: 'admin@learnio.demo', password: process.env.DEMO_ADMIN_PASSWORD || 'Admin@Learnio2026', role: 'admin' },
    { name: 'Learnio Tutor', email: 'tutor@learnio.demo', password: process.env.DEMO_TUTOR_PASSWORD || 'Tutor@Learnio2026', role: 'instructor' }
];
for (const account of demoAccounts) {
    const email = account.email.toLowerCase();
    const hash = bcrypt.hashSync(account.password, 12);
    const existing = db.prepare('SELECT id, password_hash, name, role FROM users WHERE email=?').get(email);
    if (existing) {
        const passwordChanged = !bcrypt.compareSync(account.password, existing.password_hash);
        const profileChanged = existing.name !== account.name || existing.role !== account.role;
        if (passwordChanged || profileChanged) {
            db.prepare("UPDATE users SET name=?, password_hash=?, role=?, account_status='active', email_verified_at=COALESCE(email_verified_at,CURRENT_TIMESTAMP) WHERE id=?")
                .run(account.name, hash, account.role, existing.id);
            // Only drop sessions when the password actually changed, so server restarts/auto-stop do not log users out.
            if (passwordChanged) {
                db.prepare('DELETE FROM sessions WHERE user_id=?').run(existing.id);
            }
        } else {
            db.prepare("UPDATE users SET account_status='active', email_verified_at=COALESCE(email_verified_at,CURRENT_TIMESTAMP) WHERE id=?")
                .run(existing.id);
        }
    } else {
        db.prepare("INSERT INTO users(id,name,email,password_hash,role,account_status,email_verified_at) VALUES (?,?,?,?,?,'active',CURRENT_TIMESTAMP)")
            .run(randomUUID(), account.name, email, hash, account.role);
    }
}

module.exports = db;
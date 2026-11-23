require('dotenv').config();

const db = require('../src/database');

const email = 'batch-api-96da30ac30dd4d9fb6b040670ab044f6@example.com';
const exerciseId = 'exercise-add-numbers';

const user = db.prepare(`
    SELECT id, email, xp
    FROM users
    WHERE email = ?
`).get(email);

if (!user) {
    console.log('USER NOT FOUND');
    process.exit(1);
}

console.log('\n========== USER ==========');
console.log(user);

console.log('\n========== ALL SUBMISSIONS ==========');

const submissions = db.prepare(`
    SELECT id, status, tests_passed, total_tests, xp_awarded, created_at
    FROM exercise_submissions
    WHERE user_id = ? AND exercise_id = ?
    ORDER BY created_at ASC
`).all(user.id, exerciseId);

console.table(submissions);

console.log('\n========== STATUS COUNTS ==========');

const counts = db.prepare(`
    SELECT status, COUNT(*) AS count
    FROM exercise_submissions
    WHERE user_id = ? AND exercise_id = ?
    GROUP BY status
`).all(user.id, exerciseId);

console.table(counts);

console.log('\n========== FAILED ATTEMPT COUNT ==========');

const failed = db.prepare(`
    SELECT COUNT(*) AS count
    FROM exercise_submissions
    WHERE user_id = ?
    AND exercise_id = ?
    AND status IN ('failed', 'error', 'timeout', 'running')
`).get(user.id, exerciseId);

console.log(failed);

console.log('\n========== PROGRESS ==========');

const progress = db.prepare(`
    SELECT *
    FROM user_exercise_progress
    WHERE user_id = ? AND exercise_id = ?
`).get(user.id, exerciseId);

console.log(progress);

db.close();
const { randomUUID } = require('crypto');

const db = require('../database');
const {syncAchievements}=require('../services/learningAchievements');
const { gradeSubmission } = require('../services/gradingService');
const { applyEarnedXp, activeBoost, levelProgress } = require('../services/levels');

const MAX_FAILED_ATTEMPTS = 3;

function getExercise(req, res, next) {
    try {
        const exercise = db.prepare(`
            SELECT
                e.id,
                e.course_id,
                e.lesson_id,
                e.title,
                e.description,
                e.language,
                e.activity_type,
                e.function_name,
                e.starter_code,
                e.xp_reward,
                e.time_limit_ms,
                (
                    SELECT COUNT(*)
                    FROM exercise_test_cases tc
                    WHERE tc.exercise_id = e.id
                    AND tc.is_hidden = 0
                ) AS public_test_count
            FROM exercises e
            WHERE e.id = ?
            AND e.is_published = 1
            AND EXISTS (SELECT 1 FROM courses c WHERE c.id = e.course_id AND c.is_published = 1)
        `).get(req.params.id);

        if (!exercise) {
            return res.status(404).json({
                error: 'Exercise not found'
            });
        }

        const draft = db.prepare(`
            SELECT source_code
            FROM user_exercise_drafts
            WHERE user_id = ?
            AND exercise_id = ?
        `).get(req.user.id, exercise.id);

        const progress = db.prepare(`
            SELECT attempts, best_score, completed_at
            FROM user_exercise_progress
            WHERE user_id = ?
            AND exercise_id = ?
        `).get(req.user.id, exercise.id);

        const failedAttempts = db.prepare(`
            SELECT COUNT(*) AS count
            FROM exercise_submissions
            WHERE user_id = ?
            AND exercise_id = ?
            AND infrastructure_error=0 AND status IN ('failed', 'error', 'timeout')
        `).get(req.user.id, exercise.id).count;

        if (['choice','output'].includes(exercise.activity_type)) {
            const q=db.prepare('SELECT options_json FROM exercise_questions WHERE exercise_id=?').get(exercise.id);
            exercise.options=q?JSON.parse(q.options_json):[];
        }
        res.json({
            exercise,
            draft_code: draft ? draft.source_code : null,
            progress: {
                attempts: progress ? progress.attempts : 0,
                bestScore: progress ? progress.best_score : 0,
                completed: Boolean(progress && progress.completed_at),
                failedAttempts,
                maximumFailedAttempts: MAX_FAILED_ATTEMPTS,
                remainingAttempts: Math.max(
                    0,
                    MAX_FAILED_ATTEMPTS - failedAttempts
                )
            }
        });
    } catch (error) {
        next(error);
    }
}

function saveExerciseDraft(req, res, next) {
    try {
        const code = req.body && req.body.code;

        if (typeof code !== 'string') {
            return res.status(400).json({
                error: 'Source code must be a string.'
            });
        }

        if (code.length > 20000) {
            return res.status(400).json({
                error: 'Source code exceeds the 20000 character limit.'
            });
        }

        const exercise = db.prepare(`
            SELECT id
            FROM exercises
            WHERE id = ?
            AND is_published = 1
            AND EXISTS (SELECT 1 FROM courses c WHERE c.id = exercises.course_id AND c.is_published = 1)
        `).get(req.params.id);

        if (!exercise) {
            return res.status(404).json({
                error: 'Exercise not found.'
            });
        }

        db.prepare(`
            INSERT INTO user_exercise_drafts (
                user_id,
                exercise_id,
                source_code,
                updated_at
            )
            VALUES (?, ?, ?, CURRENT_TIMESTAMP)
            ON CONFLICT(user_id, exercise_id)
            DO UPDATE SET
                source_code = excluded.source_code,
                updated_at = CURRENT_TIMESTAMP
        `).run(
            req.user.id,
            exercise.id,
            code
        );

        res.json({
            success: true,
            message: 'Draft saved successfully.'
        });

    } catch (error) {
        next(error);
    }
}
async function submitExercise(req, res, next) {
    let submissionId;
    let exercise;

    try {
        if (req.user.role !== 'student') {
            return res.status(403).json({
                error: 'Only students can submit exercise solutions.'
            });
        }

        const code = req.body && req.body.code;

        if (typeof code !== 'string' || !code.trim()) {
            return res.status(400).json({
                error: 'Source code is required.'
            });
        }

        if (code.length > 20000) {
            return res.status(400).json({
                error: 'Source code exceeds the 20000 character limit.'
            });
        }

        exercise = db.prepare(`
            SELECT
                id,
                title,
                language,
                activity_type,
                function_name,
                xp_reward,
                time_limit_ms,
                memory_limit_mb
            FROM exercises
            WHERE id = ?
            AND is_published = 1
            AND EXISTS (SELECT 1 FROM courses c WHERE c.id = exercises.course_id AND c.is_published = 1)
        `).get(req.params.id);

        if (!exercise) {
            return res.status(404).json({
                error: 'Exercise not found'
            });
        }

        const existingProgress = db.prepare(`
            SELECT completed_at
            FROM user_exercise_progress
            WHERE user_id = ?
            AND exercise_id = ?
        `).get(req.user.id, exercise.id);

        if (existingProgress && existingProgress.completed_at) {
            return res.status(409).json({
                error: 'Exercise already completed.',
                message: 'You have already completed this exercise.',
                completed: true
            });
        }

        if (!['choice','output'].includes(exercise.activity_type) && !['python','javascript','java','sql'].includes(String(exercise.language || '').toLowerCase())) {
            return res.status(400).json({
                error: 'This exercise language is not supported yet.'
            });
        }

        if (['python','javascript'].includes(String(exercise.language || '').toLowerCase()) && !['choice','output'].includes(exercise.activity_type) && !exercise.function_name) {
            return res.status(500).json({
                error: 'Exercise configuration is incomplete.'
            });
        }

        // Prevent overlapping requests for the same learner and exercise.
        if (db.prepare("SELECT 1 FROM exercise_submissions WHERE user_id=? AND exercise_id=? AND status='running'").get(req.user.id, exercise.id)) {
            return res.status(429).json({error:'A submission is already running.'});
        }
        submissionId = randomUUID();

        const startSubmission = db.transaction(() => {
            const failedAttempts = db.prepare(`
                SELECT COUNT(*) AS count
                FROM exercise_submissions
                WHERE user_id = ?
                AND exercise_id = ?
                AND infrastructure_error=0 AND status IN (
                    'failed',
                    'error',
                    'timeout',
                    'running'
                )
            `).get(
                req.user.id,
                exercise.id
            ).count;

            if (failedAttempts >= MAX_FAILED_ATTEMPTS) {
                return {
                    allowed: false,
                    failedAttempts
                };
            }

            db.prepare(`
                INSERT INTO exercise_submissions (
                    id,
                    user_id,
                    exercise_id,
                    source_code,
                    status
                )
                VALUES (?, ?, ?, ?, 'running')
            `).run(
                submissionId,
                req.user.id,
                exercise.id,
                code
            );

            db.prepare(`
                INSERT INTO user_exercise_progress (
                    id,
                    user_id,
                    exercise_id,
                    attempts
                )
                VALUES (?, ?, ?, 1)
                ON CONFLICT(user_id, exercise_id)
                DO UPDATE SET
                    attempts = attempts + 1,
                    updated_at = CURRENT_TIMESTAMP
            `).run(
                randomUUID(),
                req.user.id,
                exercise.id
            );

            return {
                allowed: true,
                failedAttempts
            };
        });

        const startResult = startSubmission();

        if (!startResult.allowed) {
            return res.status(429).json({
                error: 'Maximum failed attempts reached for this exercise.',
                message: 'You have used all 3 failed attempts for this exercise.',
                failedAttempts: startResult.failedAttempts,
                maximumFailedAttempts: MAX_FAILED_ATTEMPTS
            });
        }

        const grading = await gradeSubmission(exercise, code);

        const finishSubmission = db.transaction(() => {
            const progress = db.prepare(`
                SELECT completed_at
                FROM user_exercise_progress
                WHERE user_id = ?
                AND exercise_id = ?
            `).get(
                req.user.id,
                exercise.id
            );

            let xpAwarded = 0;
            let gain = null;

            if (grading.status === 'passed' && !progress.completed_at) {
                gain = applyEarnedXp(db, req.user.id, exercise.xp_reward, 'exercise:' + exercise.id);
                xpAwarded = gain.awarded;
            }
            if (!gain) {
                const fx = db.prepare('SELECT xp, level, lifetime_xp FROM users WHERE id=?').get(req.user.id);
                gain = {
                    awarded: 0, multiplier: 1, boost: null, levelUp: false, levelRewards: [],
                    level: Number(fx.level) || 1, totalXp: Number(fx.xp) || 0, lifetimeXp: Number(fx.lifetime_xp) || 0,
                    levelProgress: levelProgress(Number(fx.lifetime_xp) || 0), activeBoost: activeBoost(db, req.user.id)
                };
            }

            const score = Math.round(
                (grading.passed / grading.total) * 100
            );

            db.prepare(`
                UPDATE user_exercise_progress
                SET
                    best_score = MAX(best_score, ?),
                    completed_at = CASE
                        WHEN ? = 'passed'
                        THEN COALESCE(completed_at, CURRENT_TIMESTAMP)
                        ELSE completed_at
                    END,
                    updated_at = CURRENT_TIMESTAMP
                WHERE user_id = ?
                AND exercise_id = ?
            `).run(
                score,
                grading.status,
                req.user.id,
                exercise.id
            );

            db.prepare(`
                UPDATE exercise_submissions
                SET
                    status = ?,
                    stdout = ?,
                    stderr = ?,
                    tests_passed = ?,
                    total_tests = ?,
                    execution_ms = ?,
                    xp_awarded = ?
                WHERE id = ?
            `).run(
                grading.status,
                grading.stdout,
                grading.stderr,
                grading.passed,
                grading.total,
                grading.executionMs,
                xpAwarded,
                submissionId
            );

            if (grading.status === 'passed') syncAchievements(db,req.user.id);

            const updatedUser = db.prepare(`
                SELECT xp, level
                FROM users
                WHERE id = ?
            `).get(req.user.id);

            const updatedProgress = db.prepare(`
                SELECT attempts, best_score, completed_at
                FROM user_exercise_progress
                WHERE user_id = ?
                AND exercise_id = ?
            `).get(
                req.user.id,
                exercise.id
            );

            const failedAttempts = db.prepare(`
                SELECT COUNT(*) AS count
                FROM exercise_submissions
                WHERE user_id = ?
                AND exercise_id = ?
                AND infrastructure_error=0 AND status IN ('failed', 'error', 'timeout')
            `).get(
                req.user.id,
                exercise.id
            ).count;

            return {
                xp: updatedUser.xp,
                level: updatedUser.level,
                attempts: updatedProgress.attempts,
                bestScore: updatedProgress.best_score,
                completed: Boolean(updatedProgress.completed_at),
                failedAttempts,
                remainingAttempts: Math.max(
                    0,
                    MAX_FAILED_ATTEMPTS - failedAttempts
                ),
                maximumFailedAttempts: MAX_FAILED_ATTEMPTS,
                xpAwarded,
                xpMultiplier: gain.multiplier,
                levelUp: gain.levelUp,
                levelRewards: gain.levelRewards,
                levelReward: gain.levelRewards.length ? gain.levelRewards[gain.levelRewards.length - 1] : null,
                boost: gain.activeBoost,
                levelProgress: gain.levelProgress,
                lifetimeXp: gain.lifetimeXp
            };
        });

        const account = finishSubmission();

        res.json({
            submissionId,
            exerciseId: exercise.id,
            status: grading.status,
            testsPassed: grading.passed,
            totalTests: grading.total,
            publicResults: grading.publicResults,
            hiddenTests: {
                passed: grading.hiddenPassed,
                total: grading.hiddenTotal
            },
            executionMs: grading.executionMs,
            stdout: grading.stdout,
            stderr: grading.stderr,
            xpAwarded: account.xpAwarded,
            xpMultiplier: account.xpMultiplier,
            levelUp: account.levelUp,
            levelReward: account.levelReward,
            levelRewards: account.levelRewards,
            boost: account.boost,
            levelProgress: account.levelProgress,
            lifetimeXp: account.lifetimeXp,
            totalXp: account.xp,
            level: account.level,
            attempts: account.attempts,
            bestScore: account.bestScore,
            completed: account.completed,
            failedAttempts: account.failedAttempts,
            remainingAttempts: account.remainingAttempts,
            maximumFailedAttempts: account.maximumFailedAttempts
        });

    } catch (error) {
        if (submissionId) {
            try {
                // Infrastructure failures do not consume a student's graded attempt.
                db.transaction(() => {
                    const removed = db.prepare("UPDATE exercise_submissions SET status='error',infrastructure_error=1,stderr='Internal grading error. No attempt charged.' WHERE id=? AND status='running'").run(submissionId);
                    if (removed.changes) db.prepare('UPDATE user_exercise_progress SET attempts=MAX(0,attempts-1) WHERE user_id=? AND exercise_id=?').run(req.user.id, exercise.id);
                })();
            } catch (updateError) {
                console.error(
                    'Could not update failed submission:',
                    updateError
                );
            }
        }

        next(error);
    }
}

async function runExercise(req, res, next) {
    try {
        if (req.user.role !== 'student') return res.status(403).json({error:'Only students can run exercises.'});
        const code = req.body?.code;
        if (typeof code !== 'string' || !code.trim() || code.length > 20000) return res.status(400).json({error:'Invalid source code.'});
        const exercise = db.prepare(`SELECT e.* FROM exercises e JOIN courses c ON c.id=e.course_id WHERE e.id=? AND e.is_published=1 AND c.is_published=1`).get(req.params.id);
        if (!exercise) return res.status(404).json({error:'Exercise not found.'});
        if (['choice','output'].includes(exercise.activity_type) || !['python','javascript','java','sql'].includes(String(exercise.language || '').toLowerCase())) return res.status(400).json({error:'Unsupported exercise.'});
        if (['python','javascript'].includes(String(exercise.language || '').toLowerCase()) && !exercise.function_name) return res.status(400).json({error:'Unsupported exercise.'});
        if (!db.prepare('SELECT 1 FROM exercise_test_cases WHERE exercise_id=? AND is_hidden=0').get(exercise.id)) return res.status(409).json({error:'No public tests configured.'});
        const g = await gradeSubmission(exercise, code, {publicOnly:true});
        res.json({status:g.status, testsPassed:g.passed,totalTests:g.total,publicResults:g.publicResults,executionMs:g.executionMs,stdout:g.stdout,stderr:g.stderr});
    } catch (error) { next(error); }
}

module.exports = {
    runExercise,
    getExercise,
    saveExerciseDraft,
    submitExercise
};
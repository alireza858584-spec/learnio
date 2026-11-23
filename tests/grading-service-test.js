const db = require('../src/database');
const { gradeSubmission } = require('../src/services/gradingService');

async function main() {
    const exercise = db.prepare(`
        SELECT *
        FROM exercises
        WHERE id = ?
    `).get('exercise-add-numbers');

    if (!exercise) {
        throw new Error('Seed exercise not found.');
    }

    console.log('Exercise:', exercise.title);
    console.log('Function:', exercise.function_name);

    const started = Date.now();

    const result = await gradeSubmission(
        exercise,
        `
def add_numbers(a, b):
    return a + b
`
    );

    const elapsed = Date.now() - started;

    console.log('\n========== GRADING RESULT ==========');

    console.log(JSON.stringify({
        status: result.status,
        passed: result.passed,
        total: result.total,
        publicResults: result.publicResults,
        hiddenPassed: result.hiddenPassed,
        hiddenTotal: result.hiddenTotal,
        executionMs: result.executionMs,
        elapsedMs: elapsed,
        stderr: result.stderr
    }, null, 2));

    if (
        result.status !== 'passed' ||
        result.passed !== result.total ||
        result.hiddenPassed !== result.hiddenTotal
    ) {
        throw new Error('Grading service integration test failed.');
    }

    console.log('\nGRADING SERVICE TEST PASSED');
}

main().catch(error => {
    console.error('\nGRADING SERVICE TEST FAILED');
    console.error(error);
    process.exitCode = 1;
});

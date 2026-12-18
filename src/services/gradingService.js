const { isDeepStrictEqual } = require('node:util');

const db = require('../database');
const { runCodeBatch, SUPPORTED } = require('./codeRunner');

async function gradeSubmission(exercise, sourceCode, { publicOnly = false } = {}) {
    if (['choice','output'].includes(exercise.activity_type)) {
        if(publicOnly)throw Object.assign(new Error('Public runs are not supported for questions.'),{status:400});
        const question=db.prepare('SELECT answer_json FROM exercise_questions WHERE exercise_id=?').get(exercise.id);
        if(!question)throw new Error('Question is not configured.');
        const answer=JSON.parse(question.answer_json);
        const passed=typeof answer==='string'&&sourceCode.trim()===answer;
        return {status:passed?'passed':'failed',passed:Number(passed),total:1,publicResults:[],hiddenPassed:Number(passed),hiddenTotal:1,executionMs:0,stdout:'',stderr:''};
    }
    const testCases = db.prepare(`
        SELECT id, input_json, expected_json, is_hidden, position
        FROM exercise_test_cases
        WHERE exercise_id = ? AND (? = 0 OR is_hidden = 0)
        ORDER BY position ASC, id ASC
    `).all(exercise.id, Number(publicOnly));

    if (!testCases.length) {
        throw new Error('This exercise has no test cases configured.');
    }

    const normalizedCases = testCases.map(testCase => ({
        args: JSON.parse(testCase.input_json),
        expected: JSON.parse(testCase.expected_json),
        isHidden: Boolean(testCase.is_hidden),
        position: Number(testCase.position)
    }));

    const language = String(exercise.language || 'python').toLowerCase();
    if (!SUPPORTED.includes(language)) {
        throw Object.assign(new Error('This exercise language is not supported yet.'), { status: 400 });
    }

    const batch = await runCodeBatch({
        language,
        code: sourceCode,
        functionName: exercise.function_name,
        testCases: normalizedCases.map(testCase => ({
            args: testCase.args
        })),
        timeLimitMs: exercise.time_limit_ms,
        memoryLimitMb: exercise.memory_limit_mb
    });

    if (!batch.success) {
        if (batch.timedOut) {
            return {
                status: 'timeout',
                passed: 0,
                total: testCases.length,
                publicResults: testCases
                    .filter(testCase => !testCase.is_hidden)
                    .map(testCase => ({
                        position: Number(testCase.position),
                        passed: false,
                        message: 'Sandbox execution exceeded its maximum allowed time.'
                    })),
                hiddenPassed: 0,
                hiddenTotal: testCases.filter(
                    testCase => Boolean(testCase.is_hidden)
                ).length,
                executionMs: batch.executionMs,
                stdout: '',
                stderr: ''
            };
        }

        throw Object.assign(new Error(`${language} execution is unavailable.`), { status: 503 });
    }

    let passed = 0;
    let hiddenPassed = 0;
    let hiddenTotal = 0;

    let hasTimeout = false;
    let hasRuntimeError = false;
    let hasMismatch = false;

    const publicResults = [];
    const publicOutput = [];
    const publicErrors = [];

    for (let index = 0; index < testCases.length; index++) {
        const testCase = testCases[index];
        const result = batch.results[index];
        const isHidden = Boolean(testCase.is_hidden);

        if (isHidden) {
            hiddenTotal++;
        }

        let testPassed = false;
        let message = 'Output does not match the expected result.';

        if (result.timedOut) {
            hasTimeout = true;
            message = 'Execution time limit exceeded.';
        } else if (!result.success) {
            hasRuntimeError = true;
            message = 'Your code produced a runtime error.';

            if (!isHidden && result.stderr) {
                publicErrors.push(String(result.stderr).slice(0, 2000));
            }
        } else if (
            isDeepStrictEqual(
                result.result,
                JSON.parse(testCase.expected_json)
            )
        ) {
            testPassed = true;
            message = 'Test passed.';
        } else {
            hasMismatch = true;
        }

        if (testPassed) {
            passed++;

            if (isHidden) {
                hiddenPassed++;
            }
        }

        if (!isHidden) {
            publicResults.push({
                position: Number(testCase.position),
                passed: testPassed,
                message
            });

            if (result.stdout) {
                publicOutput.push(String(result.stdout).slice(0, 2000));
            }
        }
    }

    let status = 'passed';

    if (hasTimeout) {
        status = 'timeout';
    } else if (hasRuntimeError) {
        status = 'error';
    } else if (hasMismatch) {
        status = 'failed';
    }

    return {
        status,
        passed,
        total: testCases.length,
        publicResults,
        hiddenPassed,
        hiddenTotal,
        executionMs: batch.executionMs,
        stdout: publicOutput.join('\n').slice(0, 10000),
        stderr: publicErrors.join('\n').slice(0, 5000)
    };
}

module.exports = { gradeSubmission };
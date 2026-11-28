const test = require('node:test');
const assert = require('node:assert/strict');

const { runPythonBatch } = require('../src/services/pythonRunner');

const validBase = {
    code: 'def add_numbers(a, b):\n    return a + b',
    functionName: 'add_numbers',
    testCases: [{ args: [2, 3] }],
    timeLimitMs: 3000,
    memoryLimitMb: 128
};

test('rejects empty Python source', async () => {
    await assert.rejects(
        runPythonBatch({ ...validBase, code: '' }),
        /Invalid Python source code/
    );
});

test('rejects source code above the size limit', async () => {
    await assert.rejects(
        runPythonBatch({ ...validBase, code: 'x'.repeat(20001) }),
        /Invalid Python source code/
    );
});

test('rejects invalid function names', async () => {
    await assert.rejects(
        runPythonBatch({ ...validBase, functionName: 'not-valid!' }),
        /Invalid Python function name/
    );
});

test('rejects an empty test-case collection', async () => {
    await assert.rejects(
        runPythonBatch({ ...validBase, testCases: [] }),
        /Invalid test case collection/
    );
});

test('rejects more than 25 test cases', async () => {
    await assert.rejects(
        runPythonBatch({
            ...validBase,
            testCases: Array.from({ length: 26 }, () => ({ args: [1] }))
        }),
        /Invalid test case collection/
    );
});

test('rejects malformed test arguments', async () => {
    await assert.rejects(
        runPythonBatch({
            ...validBase,
            testCases: [{ args: 'not-an-array' }]
        }),
        /Invalid test arguments/
    );
});

test('rejects non-JSON test arguments', async () => {
    await assert.rejects(
        runPythonBatch({
            ...validBase,
            testCases: [{ args: [1n] }]
        }),
        /Test arguments must be valid JSON values/
    );
});

test('rejects execution time limits outside the allowed range', async () => {
    await assert.rejects(
        runPythonBatch({ ...validBase, timeLimitMs: 50 }),
        /Invalid execution time limit/
    );
});

test('rejects memory limits outside the allowed range', async () => {
    await assert.rejects(
        runPythonBatch({ ...validBase, memoryLimitMb: 16 }),
        /Invalid memory limit/
    );
});

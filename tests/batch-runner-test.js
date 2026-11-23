const { runPythonBatch } = require('../src/services/pythonRunner');

async function main() {
    console.log('Starting batch runner test...');

    const result = await runPythonBatch({
        code: `
def add_numbers(a, b):
    return a + b
`,
        functionName: 'add_numbers',
        testCases: [
            { args: [2, 3] },
            { args: [10, 15] },
            { args: [-5, 5] },
            { args: [100, -40] }
        ],
        timeLimitMs: 3000,
        memoryLimitMb: 128
    });

    console.log(JSON.stringify({
        success: result.success,
        timedOut: result.timedOut,
        executionMs: result.executionMs,
        results: result.results
    }, null, 2));

    if (!result.success) {
        throw new Error(result.stderr || 'Batch runner failed.');
    }

    if (
        result.results.length !== 4 ||
        result.results.some(item => !item.success)
    ) {
        throw new Error('Not all four test cases passed.');
    }

    console.log('BATCH RUNNER TEST PASSED');
}

main().catch(error => {
    console.error(error);
    process.exitCode = 1;
});
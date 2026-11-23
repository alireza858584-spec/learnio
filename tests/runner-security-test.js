const { runPython } = require('../src/services/pythonRunner');

async function main() {
    console.log('========== ERROR TEST ==========');

    const errorResult = await runPython({
        code: `
def add_numbers(a, b):
    return a / 0
`,
        functionName: 'add_numbers',
        args: [5, 3]
    });

    console.log(JSON.stringify(errorResult, null, 2));

    if (errorResult.success || !errorResult.stderr.includes('ZeroDivisionError')) {
        throw new Error('Python error handling test failed');
    }

    console.log('ERROR TEST PASSED');

    console.log('========== TIMEOUT TEST ==========');

    const timeoutResult = await runPython({
        code: `
def add_numbers(a, b):
    while True:
        pass
`,
        functionName: 'add_numbers',
        args: [5, 3],
        timeLimitMs: 1000,
        memoryLimitMb: 128
    });

    console.log(JSON.stringify(timeoutResult, null, 2));

    if (!timeoutResult.timedOut) {
        throw new Error('Timeout test failed');
    }

    console.log('TIMEOUT TEST PASSED');
}

main().catch(error => {
    console.error(error);
    process.exitCode = 1;
});

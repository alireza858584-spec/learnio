const { runPython } = require('../src/services/pythonRunner');

async function main() {
    console.log('========== RUNNER TEST ==========');

    const result = await runPython({
        code: `
def add_numbers(a, b):
    print("Calculating...")
    return a + b
`,
        functionName: 'add_numbers',
        args: [5, 3],
        timeLimitMs: 3000,
        memoryLimitMb: 128
    });

    console.log(JSON.stringify(result, null, 2));

    if (!result.success || result.result !== 8) {
        console.error('RUNNER TEST FAILED');
        process.exitCode = 1;
        return;
    }

    console.log('RUNNER TEST PASSED');
}

main().catch(error => {
    console.error(error);
    process.exitCode = 1;
});

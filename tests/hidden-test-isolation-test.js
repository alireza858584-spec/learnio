const { runPythonBatch } = require('../src/services/pythonRunner');

async function main() {
    const result = await runPythonBatch({
        code: `
import json

def inspect_mounted_cases(value):
    with open('/workspace/input.json', 'r', encoding='utf-8') as file:
        mounted_cases = json.load(file)
    return len(mounted_cases)
`,
        functionName: 'inspect_mounted_cases',
        testCases: [
            { args: ['case-one'] },
            { args: ['case-two'] },
            { args: ['case-three'] }
        ],
        timeLimitMs: 3000,
        memoryLimitMb: 128
    });

    if (!result.success) {
        throw new Error(result.stderr || 'Runner failed before isolation checks.');
    }

    if (result.results.length !== 3) {
        throw new Error(`Expected 3 results, received ${result.results.length}.`);
    }

    for (const [index, item] of result.results.entries()) {
        if (!item.success || item.result !== 1) {
            throw new Error(
                `Test ${index + 1} could access more than its own test case: ` +
                JSON.stringify(item)
            );
        }
    }

    console.log('HIDDEN TEST INPUT ISOLATION TEST PASSED');
}

main().catch(error => {
    console.error('HIDDEN TEST INPUT ISOLATION TEST FAILED');
    console.error(error);
    process.exitCode = 1;
});

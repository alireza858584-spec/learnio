'use strict';
// Child-process harness for JavaScript exercises. Runs student code in a fresh vm context.
const vm = require('node:vm');
const MARKER = '__LEARNIO_JS_RESULT__';

function format(value) {
    if (typeof value === 'string') return value;
    try { return JSON.stringify(value); } catch { return String(value); }
}

let input = '';
process.stdin.setEncoding('utf8');
process.stdin.on('data', chunk => { input += chunk; });
process.stdin.on('end', async () => {
    let payload;
    try {
        payload = JSON.parse(input);
    } catch {
        process.stdout.write(MARKER + JSON.stringify({ ok: false, error: 'Invalid runner input.' }));
        return;
    }
    const { code, functionName, tests, timeLimitMs } = payload;
    const results = [];
    for (const args of tests) {
        const logs = [];
        const sandbox = {
            console: {
                log: (...items) => logs.push(items.map(format).join(' ')),
                error: (...items) => logs.push(items.map(format).join(' '))
            },
            Math, JSON, Array, Object, String, Number, Boolean, Map, Set,
            parseInt, parseFloat, isNaN, isFinite, undefined
        };
        const context = vm.createContext(sandbox, { codeGeneration: { strings: false, wasm: false } });
        const item = { ok: false, timed_out: false, result: null, stdout: '', stderr: '' };
        try {
            new vm.Script(code, { filename: 'student.js' }).runInContext(context, { timeout: timeLimitMs });
            const call = new vm.Script(`(${functionName})(...${JSON.stringify(args)})`, { filename: 'call.js' });
            const value = call.runInContext(context, { timeout: timeLimitMs });
            // Async exercises return a Promise; wait for its settled value.
            const resolved = value && typeof value.then === 'function' ? await value : value;
            item.result = JSON.parse(JSON.stringify(resolved === undefined ? null : resolved));
            item.ok = true;
        } catch (error) {
            const message = String(error && error.message || error);
            if (/timed out/i.test(message)) {
                item.timed_out = true;
                item.stderr = 'Execution time limit exceeded.';
            } else {
                item.stderr = String(error && error.stack || error).slice(0, 2000);
            }
        }
        item.stdout = logs.join('\n').slice(0, 10000);
        results.push(item);
        if (item.timed_out) {
            for (let i = results.length; i < tests.length; i++) {
                results.push({ ok: false, timed_out: true, result: null, stdout: '', stderr: 'Not executed because an earlier test timed out.' });
            }
            break;
        }
    }
    process.stdout.write(MARKER + JSON.stringify({ ok: true, results }));
});

// Language dispatcher for graded code execution.
// Python uses the Docker sandbox. JavaScript and SQL run in short-lived child processes.
// Java uses the local JDK (javac/java) when it is installed.
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawn, spawnSync } = require('node:child_process');
const { runPythonBatch } = require('./pythonRunner');

const MAX_CODE_LENGTH = 20000;
const MAX_TEST_CASES = 25;
const JS_MARKER = '__LEARNIO_JS_RESULT__';
const SQL_MARKER = '__LEARNIO_SQL_RESULT__';
const SUPPORTED = ['python', 'javascript', 'java', 'sql'];
// Keep Java exercises small and fast inside the server container.
const JAVA_FLAGS = ['-Xmx256m', '-XX:+UseSerialGC', '-XX:TieredStopAtLevel=1'];
const JAVAC_FLAGS = JAVA_FLAGS.map(flag => '-J' + flag);

function validateCommon(options) {
    if (!options || typeof options !== 'object') throw new TypeError('Runner options are required.');
    const { code, testCases } = options;
    if (typeof code !== 'string' || !code.trim() || code.length > MAX_CODE_LENGTH) {
        throw new TypeError('Invalid source code.');
    }
    if (!Array.isArray(testCases) || testCases.length === 0 || testCases.length > MAX_TEST_CASES) {
        throw new TypeError('Invalid test case collection.');
    }
    const timeLimitMs = Number(options.timeLimitMs || 3000);
    if (!Number.isInteger(timeLimitMs) || timeLimitMs < 100 || timeLimitMs > 10000) {
        throw new RangeError('Invalid execution time limit.');
    }
    return { code, testCases, timeLimitMs };
}

function runChild(scriptPath, payload, timeoutMs) {
    return new Promise(resolve => {
        let child;
        try {
            child = spawn(process.execPath, [scriptPath], {
                windowsHide: true,
                stdio: ['pipe', 'pipe', 'pipe'],
                env: { PATH: process.env.PATH || '', NODE_ENV: 'production' }
            });
        } catch (error) {
            resolve({ timedOut: false, stdout: '', stderr: error.message, exitCode: -1 });
            return;
        }
        let stdout = '';
        let stderr = '';
        let timedOut = false;
        let settled = false;
        const finish = result => {
            if (settled) return;
            settled = true;
            clearTimeout(timer);
            resolve(result);
        };
        const timer = setTimeout(() => {
            timedOut = true;
            try { child.kill(); } catch { /* ignore */ }
        }, timeoutMs);
        child.stdout.setEncoding('utf8');
        child.stderr.setEncoding('utf8');
        child.stdout.on('data', chunk => { stdout = (stdout + chunk).slice(0, 200000); });
        child.stderr.on('data', chunk => { stderr = (stderr + chunk).slice(0, 10000); });
        child.on('error', error => finish({ timedOut, stdout, stderr: error.message, exitCode: -1 }));
        child.on('close', code => finish({ timedOut, stdout, stderr, exitCode: code }));
        try {
            child.stdin.end(JSON.stringify(payload));
        } catch { /* child exited early */ }
    });
}

function parseMarker(stdout, marker) {
    const line = stdout.trim();
    if (!line.startsWith(marker) || line.includes('\n')) throw new Error('Invalid runner response.');
    return JSON.parse(line.slice(marker.length));
}

function normalizeResults(payload, testCount, startedAt) {
    if (!payload || payload.ok !== true || !Array.isArray(payload.results)) {
        throw new Error('Runner failed.');
    }
    const results = payload.results.slice(0, testCount).map(item => ({
        success: item.ok === true,
        timedOut: item.timed_out === true,
        result: item.result === undefined ? null : item.result,
        stdout: String(item.stdout || '').slice(0, 10000),
        stderr: String(item.stderr || '').slice(0, 10000),
        executionMs: 0
    }));
    while (results.length < testCount) {
        results.push({ success: false, timedOut: false, result: null, stdout: '', stderr: 'Test did not run.', executionMs: 0 });
    }
    return {
        success: true,
        timedOut: results.some(item => item.timedOut),
        results,
        executionMs: Date.now() - startedAt,
        stderr: ''
    };
}

function timedOutBatch(testCount, startedAt) {
    return {
        success: true,
        timedOut: true,
        results: Array.from({ length: testCount }, () => ({
            success: false, timedOut: true, result: null, stdout: '', stderr: 'Execution time limit exceeded.', executionMs: 0
        })),
        executionMs: Date.now() - startedAt,
        stderr: ''
    };
}

async function runJavaScriptBatch(options) {
    const { code, testCases, timeLimitMs } = validateCommon(options);
    const functionName = options.functionName;
    if (typeof functionName !== 'string' || !/^[A-Za-z_][A-Za-z0-9_]{0,63}$/.test(functionName)) {
        throw new TypeError('Invalid JavaScript function name.');
    }
    const startedAt = Date.now();
    const tests = testCases.map(testCase => {
        if (!testCase || !Array.isArray(testCase.args) || testCase.args.length > 20) throw new TypeError('Invalid test arguments.');
        return JSON.parse(JSON.stringify(testCase.args));
    });
    const child = await runChild(path.join(__dirname, 'jsHarness.js'), { code, functionName, tests, timeLimitMs }, timeLimitMs * tests.length + 4000);
    if (child.timedOut) return timedOutBatch(tests.length, startedAt);
    let payload;
    try { payload = parseMarker(child.stdout, JS_MARKER); } catch { throw Object.assign(new Error('JavaScript execution failed.'), { status: 503 }); }
    return normalizeResults(payload, tests.length, startedAt);
}

function stripSqlComments(sql) {
    // Remove -- line comments and /* block */ comments that sit outside
    // quoted strings, so the read-only check sees the real statement.
    const source = String(sql);
    let out = '';
    let i = 0;
    while (i < source.length) {
        const ch = source[i];
        if (ch === "'" || ch === '"') {
            const quote = ch;
            out += ch;
            i++;
            while (i < source.length) {
                out += source[i];
                if (source[i] === quote) {
                    if (source[i + 1] === quote) {
                        out += source[i + 1];
                        i += 2;
                        continue;
                    }
                    i++;
                    break;
                }
                i++;
            }
            continue;
        }
        if (ch === '-' && source[i + 1] === '-') {
            while (i < source.length && source[i] !== '\n') i++;
            continue;
        }
        if (ch === '/' && source[i + 1] === '*') {
            const end = source.indexOf('*/', i + 2);
            i = end < 0 ? source.length : end + 2;
            out += ' ';
            continue;
        }
        out += ch;
        i++;
    }
    return out;
}

function normalizeSqlQuery(sql) {
    return stripSqlComments(sql).replace(/[\s;]+$/, '').trim();
}

async function runSqlBatch(options) {
    const { code, testCases, timeLimitMs } = validateCommon(options);
    const query = normalizeSqlQuery(code);
    if (!/^(select|with)\b/i.test(query)) {
        throw Object.assign(new Error('Only read-only SELECT queries are allowed.'), { status: 400 });
    }
    const startedAt = Date.now();
    const tests = testCases.map(testCase => {
        if (!testCase || !Array.isArray(testCase.args)) throw new TypeError('Invalid test arguments.');
        const setup = Array.isArray(testCase.args[0]) ? testCase.args[0] : testCase.args;
        return setup.map(String);
    });
    const child = await runChild(path.join(__dirname, 'sqlHarness.js'), { query, tests, timeLimitMs }, timeLimitMs * tests.length + 4000);
    if (child.timedOut) return timedOutBatch(tests.length, startedAt);
    let payload;
    try { payload = parseMarker(child.stdout, SQL_MARKER); } catch { throw Object.assign(new Error('SQL execution failed.'), { status: 503 }); }
    return normalizeResults(payload, tests.length, startedAt);
}

function javaAvailable() {
    try {
        const result = spawnSync('javac', ['-version'], { windowsHide: true, timeout: 5000, stdio: 'ignore' });
        return result.status === 0;
    } catch { return false; }
}

async function runJavaBatch(options) {
    const { code, testCases, timeLimitMs } = validateCommon(options);
    if (!javaAvailable()) {
        throw Object.assign(new Error('Java runtime (JDK) is not installed on the server.'), { status: 503 });
    }
    const startedAt = Date.now();
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'learnio-java-'));
    try {
        fs.writeFileSync(path.join(dir, 'Main.java'), code, 'utf8');
        const compile = spawnSync('javac', [...JAVAC_FLAGS, '-encoding', 'UTF-8', 'Main.java'], { cwd: dir, windowsHide: true, timeout: 20000, encoding: 'utf8' });
        if (compile.status !== 0) {
            const message = String(compile.stderr || compile.stdout || 'Compilation failed.').slice(0, 2000);
            return {
                success: true, timedOut: false, executionMs: Date.now() - startedAt, stderr: '',
                results: testCases.map(() => ({ success: false, timedOut: false, result: null, stdout: '', stderr: message, executionMs: 0 }))
            };
        }
        const results = [];
        for (const testCase of testCases) {
            const args = Array.isArray(testCase.args) ? testCase.args.map(String) : [];
            const run = spawnSync('java', [...JAVA_FLAGS, '-cp', dir, 'Main', ...args], { cwd: dir, windowsHide: true, timeout: timeLimitMs, encoding: 'utf8', maxBuffer: 1024 * 1024 });
            if (run.error && run.error.code === 'ETIMEDOUT') {
                results.push({ success: false, timedOut: true, result: null, stdout: '', stderr: 'Execution time limit exceeded.', executionMs: 0 });
                continue;
            }
            const stdout = String(run.stdout || '').replace(/\r\n/g, '\n').trimEnd();
            const stderr = String(run.stderr || '').slice(0, 2000);
            results.push({
                success: run.status === 0,
                timedOut: false,
                result: run.status === 0 ? stdout : null,
                stdout,
                stderr: run.status === 0 ? '' : (stderr || 'Program exited with an error.'),
                executionMs: 0
            });
        }
        return { success: true, timedOut: results.some(item => item.timedOut), results, executionMs: Date.now() - startedAt, stderr: '' };
    } finally {
        try { fs.rmSync(dir, { recursive: true, force: true, maxRetries: 3, retryDelay: 100 }); } catch { /* ignore */ }
    }
}

async function runCodeBatch(options) {
    const language = String(options && options.language || 'python').toLowerCase();
    if (!SUPPORTED.includes(language)) throw Object.assign(new Error('This exercise language is not supported yet.'), { status: 400 });
    if (language === 'python') return runPythonBatch(options);
    if (language === 'javascript') return runJavaScriptBatch(options);
    if (language === 'sql') return runSqlBatch(options);
    return runJavaBatch(options);
}

module.exports = { runCodeBatch, runJavaScriptBatch, runSqlBatch, runJavaBatch, normalizeSqlQuery, SUPPORTED };

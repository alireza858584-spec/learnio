const fs = require('fs');
const os = require('os');
const path = require('path');
const { randomUUID } = require('crypto');
const { spawn, execFile } = require('child_process');
const { promisify } = require('node:util');
const execFileAsync=promisify(execFile);

const IMAGE = process.env.PYTHON_SANDBOX_IMAGE || 'learnio-python-sandbox:1.0';

const MAX_CODE_LENGTH = 20000;
const MAX_OUTPUT_LENGTH = 10000;
const MAX_DOCKER_OUTPUT = 65536;
const MAX_TEST_CASES = 25;
const MAX_BATCH_DURATION_MS = 90000;
const MAX_INPUT_BYTES = 16384;
const MAX_CONCURRENT_BATCHES = 2;
let activeBatches = 0;

function parseSandboxResult(stdout) {
    const marker = '__LEARNIO_BATCH_RESULT_91a7d2__';
    // The entire response is untrusted. A marker printed in student output
    // must never replace an earlier response or assert a grade.
    const line = stdout.trim();
    if (!line.startsWith(marker) || line.includes('\n')) {
        throw new Error('Invalid sandbox response framing.');
    }
    const payload = JSON.parse(line.slice(marker.length));
    const item = payload?.results?.[0];
    if (payload?.ok !== true || !Array.isArray(payload.results) || payload.results.length !== 1 ||
        !item || typeof item.ok !== 'boolean' || typeof item.timed_out !== 'boolean' ||
        (item.ok && item.timed_out) || !Object.hasOwn(item, 'result') ||
        typeof item.stdout !== 'string' || typeof item.stderr !== 'string') {
        throw new Error('Invalid sandbox response schema.');
    }
    return item;
}


const DOCKER_STARTUP_ALLOWANCE_MS = 25000;
const DOCKER_SHUTDOWN_GRACE_MS = 5000;

function validateOptions(options) {
    if (!options || typeof options !== 'object') {
        throw new TypeError('Runner options are required.');
    }

    const { code, functionName, testCases } = options;

    if (
        typeof code !== 'string' ||
        code.length === 0 ||
        code.length > MAX_CODE_LENGTH
    ) {
        throw new TypeError('Invalid Python source code.');
    }

    if (
        typeof functionName !== 'string' ||
        !/^[A-Za-z_][A-Za-z0-9_]{0,63}$/.test(functionName)
    ) {
        throw new TypeError('Invalid Python function name.');
    }

    if (
        !Array.isArray(testCases) ||
        testCases.length === 0 ||
        testCases.length > MAX_TEST_CASES
    ) {
        throw new TypeError('Invalid test case collection.');
    }

    const normalizedTests = testCases.map(testCase => {
        if (!testCase || !Array.isArray(testCase.args) || testCase.args.length > 20) {
            throw new TypeError('Invalid test arguments.');
        }

        try {
            const serialized = JSON.stringify(testCase.args);

            if (serialized === undefined || Buffer.byteLength(serialized) > MAX_INPUT_BYTES) {
                throw new Error('Invalid JSON.');
            }

            return JSON.parse(serialized);
        } catch {
            throw new TypeError('Test arguments must be valid JSON values.');
        }
    });

    const timeLimitMs = Number(options.timeLimitMs || 3000);
    const memoryLimitMb = Number(options.memoryLimitMb || 128);

    if (
        !Number.isInteger(timeLimitMs) ||
        timeLimitMs < 100 ||
        timeLimitMs > 10000
    ) {
        throw new RangeError('Invalid execution time limit.');
    }

    if (
        !Number.isInteger(memoryLimitMb) ||
        memoryLimitMb < 32 ||
        memoryLimitMb > 512
    ) {
        throw new RangeError('Invalid memory limit.');
    }

    return {
        code,
        functionName,
        testCases: normalizedTests,
        timeLimitMs,
        memoryLimitMb
    };
}

function createPythonWrapper() {
    return String.raw`
import contextlib
import io
import json
import os
import signal
import sys
import time
import traceback

MARKER = "__LEARNIO_BATCH_RESULT_91a7d2__"

class ExecutionTimedOut(BaseException):
    pass

def timeout_handler(signum, frame):
    raise ExecutionTimedOut("Execution time limit exceeded.")

def run_one_test(source, function_name, args, time_limit_ms):
    captured_stdout = io.StringIO()
    captured_stderr = io.StringIO()

    started = time.monotonic()

    result_payload = {
        "ok": False,
        "timed_out": False,
        "result": None,
        "stdout": "",
        "stderr": "",
        "execution_ms": 0
    }

    try:
        signal.signal(signal.SIGALRM, timeout_handler)
        signal.setitimer(signal.ITIMER_REAL, time_limit_ms / 1000.0)

        namespace = {"__name__": "__main__"}

        with contextlib.redirect_stdout(captured_stdout):
            with contextlib.redirect_stderr(captured_stderr):
                exec(compile(source, "student.py", "exec"), namespace)

                function = namespace.get(function_name)

                if not callable(function):
                    raise TypeError("Required function was not defined.")

                value = function(*args)

        result_payload["result"] = json.loads(
            json.dumps(value, ensure_ascii=False, allow_nan=False)
        )
        result_payload["ok"] = True

    except ExecutionTimedOut:
        result_payload["timed_out"] = True
        result_payload["stderr"] = "Execution time limit exceeded."

    except BaseException:
        result_payload["stderr"] = traceback.format_exc()[:10000]

    finally:
        try:
            signal.setitimer(signal.ITIMER_REAL, 0)
            signal.signal(signal.SIGALRM, signal.SIG_DFL)
        except Exception:
            pass

        result_payload["stdout"] = captured_stdout.getvalue()[:10000]

        captured_error = captured_stderr.getvalue()[:10000]

        if captured_error:
            result_payload["stderr"] = (
                result_payload["stderr"] + "\n" + captured_error
            )[:10000]

        result_payload["execution_ms"] = int(
            (time.monotonic() - started) * 1000
        )

    return result_payload

def main():
    with open("/workspace/input.json", "r", encoding="utf-8") as file:
        test_args = json.load(file)

    with open("/workspace/student.py", "r", encoding="utf-8") as file:
        source = file.read()

    function_name = os.environ["LEARNIO_FUNCTION_NAME"]
    time_limit_ms = int(os.environ["LEARNIO_TIME_LIMIT_MS"])

    if not hasattr(signal, "setitimer"):
        raise RuntimeError("Python execution timer is unavailable.")

    results = []

    for index, args in enumerate(test_args):
        result = run_one_test(
            source,
            function_name,
            args,
            time_limit_ms
        )

        results.append(result)

        if result["timed_out"]:
            remaining = len(test_args) - len(results)

            for _ in range(remaining):
                results.append({
                    "ok": False,
                    "timed_out": True,
                    "result": None,
                    "stdout": "",
                    "stderr": "Execution time limit exceeded.",
                    "execution_ms": 0
                })

            break

    payload = {
        "ok": True,
        "results": results
    }

    serialized = json.dumps(
        payload,
        ensure_ascii=False,
        allow_nan=False
    )

    sys.__stdout__.write(MARKER + serialized + "\n")
    sys.__stdout__.flush()

try:
    main()
except BaseException:
    error_payload = {
        "ok": False,
        "error": traceback.format_exc()[:10000],
        "results": []
    }

    sys.__stdout__.write(
        MARKER +
        json.dumps(error_payload, ensure_ascii=False) +
        "\n"
    )
    sys.__stdout__.flush()
`;
}

function runDocker(args, timeoutMs, containerName, maxOutput = MAX_DOCKER_OUTPUT) {
    return new Promise(resolve => {
        let child;

        try {
            child = spawn('docker', args, {
                windowsHide: true,
                stdio: ['ignore', 'pipe', 'pipe']
            });
        } catch (error) {
            resolve({
                exitCode: -1,
                stdout: '',
                stderr: error.message,
                timedOut: false,
                outputLimitExceeded: false
            });
            return;
        }

        let stdout = '';
        let stderr = '';
        let timedOut = false;
        let outputLimitExceeded = false;
        let settled = false;
        let killRequested = false;

        function requestContainerStop() {
            if (killRequested) return;
            killRequested = true;

            try {
                const killer = spawn(
                    'docker',
                    ['kill', containerName],
                    {
                        windowsHide: true,
                        stdio: 'ignore'
                    }
                );

                killer.on('error', () => {});
            } catch {
                // Final cleanup handles remaining containers.
            }

            try {
                child.kill();
            } catch {
                // Process may already have exited.
            }
        }

        function finish(result) {
            if (settled) return;

            settled = true;
            clearTimeout(timer);
            resolve(result);
        }

        const timer = setTimeout(() => {
            timedOut = true;
            requestContainerStop();
        }, timeoutMs);

        child.stdout.setEncoding('utf8');
        child.stderr.setEncoding('utf8');
        child.stdout.on('data', chunk => {
            if (settled) return;

            stdout = (stdout + chunk.toString('utf8')).slice(0, maxOutput + 1);

            if (stdout.length > maxOutput) {
                outputLimitExceeded = true;
                requestContainerStop();
            }
        });

        child.stderr.on('data', chunk => {
            if (settled) return;

            stderr = (stderr + chunk.toString('utf8')).slice(0, maxOutput + 1);

            if (stderr.length > maxOutput) {
                outputLimitExceeded = true;
                requestContainerStop();
            }
        });

        child.on('error', error => {
            finish({
                exitCode: -1,
                stdout,
                stderr: error.message,
                timedOut,
                outputLimitExceeded
            });
        });

        child.on('close', code => {
            finish({
                exitCode: code,
                stdout,
                stderr,
                timedOut,
                outputLimitExceeded
            });
        });
    });
}

async function runPythonBatch(options) {
    const config = validateOptions(options);
    if(process.env.NODE_ENV==='production' && process.env.ENABLE_PUBLIC_SANDBOX!=='true') throw Object.assign(new Error('Public code execution disabled pending security verification.'),{status:503});
    if (activeBatches >= MAX_CONCURRENT_BATCHES) {
        throw Object.assign(new Error('Sandbox is busy. Try again shortly.'), { status: 503 });
    }
    activeBatches++;
    try { return await executeBatch(config); }
    finally { activeBatches--; }
}

async function executeBatch(config) {
    const startedAt = Date.now();

    const results = [];
    let totalExecutionMs = 0;
    const batchDeadline = startedAt + MAX_BATCH_DURATION_MS;

    // Each test case gets its own container and workspace. Student code can
    // inspect its mounted input file, so a container must never receive the
    // arguments for other (including hidden) test cases.
    for (let index = 0; index < config.testCases.length; index++) {
        const testCase = config.testCases[index];
        const remainingBatchMs = batchDeadline - Date.now();

        if (remainingBatchMs <= 0) {
            for (let remaining = index;
                remaining < config.testCases.length;
                remaining++) {
                results.push({
                    success: false,
                    timedOut: true,
                    result: null,
                    stdout: '',
                    stderr: 'Submission exceeded the total sandbox time limit.',
                    executionMs: 0
                });
            }

            return {
                success: true,
                timedOut: true,
                results,
                executionMs: Date.now() - startedAt,
                stderr: ''
            };
        }

        const containerName =
            'learnio-test-' + randomUUID().replace(/-/g, '');

        const workspace = fs.mkdtempSync(
            path.join(os.tmpdir(), 'learnio-python-test-')
        );

        try {
            // Docker runs as an unrelated UID on Linux. The workspace contains only
            // this submission and one test input. Use a dedicated execution host.
            fs.chmodSync(workspace, 0o755);
            const wrapperPath = path.join(workspace, 'main.py');
            const studentPath = path.join(workspace, 'student.py');
            const inputPath = path.join(workspace, 'input.json');

            fs.writeFileSync(wrapperPath, createPythonWrapper(), {
                encoding: 'utf8',
                mode: 0o444
            });

            fs.writeFileSync(studentPath, config.code, {
                encoding: 'utf8',
                mode: 0o444
            });

            // Only the current test's arguments are mounted into this
            // container. The expected result and all other cases stay in
            // the Node.js grading process.
            fs.writeFileSync(
                inputPath,
                JSON.stringify([testCase]),
                {
                    encoding: 'utf8',
                    mode: 0o444
                }
            );

            const dockerArgs = [
                'run',
                '--rm',
                '--name', containerName,
                '--label', 'learnio.sandbox=true',
                '--pull', 'never',
                '--network', 'none',
                '--memory', `${config.memoryLimitMb}m`,
                '--memory-swap', `${config.memoryLimitMb}m`,
                '--cpus', '0.5',
                '--pids-limit', '64',
                '--read-only',
                '--tmpfs', '/tmp:rw,noexec,nosuid,nodev,size=16m',
                '--cap-drop', 'ALL',
                '--security-opt', 'no-new-privileges',
                '--user', '10001:10001',
                '--env', `LEARNIO_FUNCTION_NAME=${config.functionName}`,
                '--env', `LEARNIO_TIME_LIMIT_MS=${config.timeLimitMs}`,
                '--mount',
                `type=bind,source=${workspace},target=/workspace,readonly`,
                IMAGE,
                'python', '-I', '-B', '/workspace/main.py'
            ];

            const totalTimeoutMs = Math.min(
                DOCKER_STARTUP_ALLOWANCE_MS +
                    config.timeLimitMs +
                    DOCKER_SHUTDOWN_GRACE_MS,
                remainingBatchMs
            );

            const dockerResult = await runDocker(
                dockerArgs,
                totalTimeoutMs,
                containerName
            );

            if (dockerResult.timedOut) {
                // Preserve completed results and mark this and all remaining
                // tests as timed out. No unexecuted test input enters a
                // container after this point.
                results.push({
                    success: false,
                    timedOut: true,
                    result: null,
                    stdout: '',
                    stderr: 'Sandbox execution exceeded its maximum allowed time.',
                    executionMs: totalTimeoutMs
                });

                for (let remaining = index + 1;
                    remaining < config.testCases.length;
                    remaining++) {
                    results.push({
                        success: false,
                        timedOut: true,
                        result: null,
                        stdout: '',
                        stderr: 'Not executed because an earlier test exceeded the sandbox time limit.',
                        executionMs: 0
                    });
                }

                return {
                    success: true,
                    timedOut: true,
                    results,
                    executionMs: Date.now() - startedAt,
                    stderr: ''
                };
            }

            if (dockerResult.outputLimitExceeded) {
                return {
                    success: false,
                    timedOut: false,
                    results: [],
                    executionMs: Date.now() - startedAt,
                    stderr: 'Sandbox output limit exceeded.'
                };
            }

            let result;
            try {
                if (dockerResult.exitCode !== 0) throw new Error('Sandbox failed.');
                result = parseSandboxResult(dockerResult.stdout);
            } catch {
                return {
                    success: false, timedOut: false, results: [],
                    executionMs: Date.now() - startedAt,
                    stderr: 'Sandbox execution failed or returned an invalid result.'
                };
            }

            results.push({
                success: result.ok === true,
                timedOut: result.timed_out === true,
                result: result.result,
                stdout: String(result.stdout || '').slice(0, MAX_OUTPUT_LENGTH),
                stderr: String(result.stderr || '').slice(0, MAX_OUTPUT_LENGTH),
                executionMs: Date.now() - startedAt
            });

            if (result.timed_out === true) {
                for (let remaining = index + 1;
                    remaining < config.testCases.length;
                    remaining++) {
                    results.push({
                        success: false,
                        timedOut: true,
                        result: null,
                        stdout: '',
                        stderr: 'Not executed because an earlier test exceeded the sandbox time limit.',
                        executionMs: 0
                    });
                }

                return {
                    success: true,
                    timedOut: true,
                    results,
                    executionMs: Date.now() - startedAt,
                    stderr: ''
                };
            }

        } finally {
            try {
                await execFileAsync('docker', ['rm', '-f', containerName], {
                    windowsHide: true,
                    timeout: DOCKER_SHUTDOWN_GRACE_MS, maxBuffer: 65536
                });
            } catch {
                // Container may already have been removed by --rm.
            }

            try {
                fs.rmSync(workspace, {
                    recursive: true,
                    force: true,
                    maxRetries: 3,
                    retryDelay: 100
                });
            } catch {
                // Best-effort cleanup.
            }
        }
    }

    totalExecutionMs = Date.now() - startedAt;

    return {
        success: true,
        timedOut: results.some(result => result.timedOut),
        results,
        executionMs: totalExecutionMs,
        stderr: ''
    };
}

// Backward-compatible single-test runner.
async function runPython(options) {
    const batch = await runPythonBatch({
        code: options.code,
        functionName: options.functionName,
        testCases: [{ args: options.args }],
        timeLimitMs: options.timeLimitMs,
        memoryLimitMb: options.memoryLimitMb
    });

    if (!batch.success || !batch.results.length) {
        return {
            success: false,
            timedOut: batch.timedOut,
            result: null,
            stdout: '',
            stderr: batch.stderr || 'Sandbox execution failed.',
            executionMs: batch.executionMs
        };
    }

    const result = batch.results[0];

    return {
        ...result,
        executionMs: batch.executionMs
    };
}

module.exports = {
    runPython,
    runPythonBatch,
    parseSandboxResult
};
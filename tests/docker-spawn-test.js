const { spawn } = require('child_process');

const started = Date.now();

const child = spawn('docker', [
    'run',
    '--rm',
    '--network', 'none',
    '--memory', '128m',
    '--memory-swap', '128m',
    '--cpus', '0.5',
    '--pids-limit', '64',
    '--read-only',
    '--cap-drop', 'ALL',
    '--security-opt', 'no-new-privileges',
    '--user', '10001:10001',
    'learnio-python-sandbox:1.0',
    'python', '-c', 'print(42)'
], {
    windowsHide: true,
    stdio: ['ignore', 'pipe', 'pipe']
});

let stdout = '';
let stderr = '';

child.stdout.on('data', chunk => stdout += chunk.toString());
child.stderr.on('data', chunk => stderr += chunk.toString());

child.on('error', error => {
    console.error('SPAWN ERROR:', error.message);
});

child.on('close', code => {
    console.log('Exit code:', code);
    console.log('Elapsed:', Date.now() - started, 'ms');
    console.log('STDOUT:', stdout);
    console.log('STDERR:', stderr);
});

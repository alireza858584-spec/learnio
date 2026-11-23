const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawn } = require('child_process');

async function main() {
    const workspace = fs.mkdtempSync(
        path.join(os.tmpdir(), 'learnio-mount-test-')
    );

    try {
        fs.writeFileSync(
            path.join(workspace, 'input.txt'),
            'LEARNIO_MOUNT_OK'
        );

        console.log('Workspace:', workspace);

        const args = [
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
            '--mount',
            `type=bind,source=${workspace},target=/workspace,readonly`,
            'learnio-python-sandbox:1.0',
            'python', '-c',
            "print(open('/workspace/input.txt').read())"
        ];

        const started = Date.now();

        const child = spawn('docker', args, {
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

    } finally {
        // Keep the temporary directory until the Docker process finishes.
    }
}

main().catch(console.error);

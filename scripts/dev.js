const { spawn } = require('child_process');
const path = require('path');

const rootDir = path.resolve(__dirname, '..');
const isWindows = process.platform === 'win32';
const npmCmd = isWindows ? 'npm.cmd' : 'npm';

function runProcess(name, args) {
  const child = spawn(npmCmd, args, {
    cwd: rootDir,
    stdio: 'inherit',
    shell: isWindows,
  });

  child.on('error', (err) => {
    console.error(`[${name}] Failed to start:`, err.message);
  });

  return child;
}

const server = runProcess('server', ['--prefix', 'server', 'run', 'dev']);
const client = runProcess('client', ['--prefix', 'client', 'run', 'dev']);

function shutdown() {
  if (!server.killed) server.kill('SIGINT');
  if (!client.killed) client.kill('SIGINT');
  process.exit(0);
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);

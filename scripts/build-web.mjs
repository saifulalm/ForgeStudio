import { spawn, spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// Vite transforms config and sources through a long-lived esbuild service fed
// over stdin. Sandboxes that close that pipe kill the service, so probe it once:
// when it answers, run the workspace's own build command unchanged; when it does
// not, run the esbuild CLI build that writes the same bundle into web/dist.
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const webRoot = path.join(root, 'web');

const probe = spawnSync(
  process.execPath,
  ['--input-type=module', '-e', "import('esbuild').then((e) => e.transform('const a = 1', {})).then(() => process.exit(0), () => process.exit(3))"],
  { cwd: webRoot, stdio: 'ignore', timeout: 20000 },
);

const serviceUp = probe.status === 0;
if (!serviceUp) console.log('[build] esbuild service tidak tersedia; memakai build CLI esbuild (dist sama).');

const child = serviceUp
  ? spawn(process.platform === 'win32' ? 'npm.cmd' : 'npm', ['--workspace', 'web', 'run', 'build'], {
      cwd: root,
      stdio: 'inherit',
      shell: process.platform === 'win32',
    })
  : spawn(process.execPath, [path.join(webRoot, 'scripts', 'build.mjs')], { cwd: webRoot, stdio: 'inherit' });

child.on('exit', (code, signal) => {
  if (signal) process.kill(process.pid, signal);
  process.exit(code ?? 1);
});

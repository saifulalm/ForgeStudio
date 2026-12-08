import { spawn, spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// Vite transforms sources through a long-lived esbuild service process fed over
// stdin. Sandboxes that close that pipe kill the service, so probe it once: when
// it answers, run the normal Vite build; when it does not, run the esbuild CLI
// build that writes the same bundle into web/dist.
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const webRoot = path.join(root, 'web');

const probe = spawnSync(
  process.execPath,
  ['--input-type=module', '-e', "import('esbuild').then((e) => e.transform('const a = 1', {})).then(() => process.exit(0), () => process.exit(3))"],
  { cwd: webRoot, stdio: 'ignore', timeout: 20000 },
);

const serviceUp = probe.status === 0;
const args = serviceUp
  ? [path.join(root, 'node_modules', 'vite', 'bin', 'vite.js'), 'build']
  : [path.join(webRoot, 'scripts', 'build.mjs')];

if (!serviceUp) console.log('[build] esbuild service tidak tersedia; memakai build CLI esbuild (dist sama).');

const child = spawn(process.execPath, args, { cwd: webRoot, stdio: 'inherit' });
child.on('exit', (code, signal) => {
  if (signal) process.kill(process.pid, signal);
  process.exit(code ?? 1);
});

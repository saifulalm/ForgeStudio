import { spawn, spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// Vite transforms sources through a long-lived esbuild service process fed over
// stdin. Some sandboxes close that pipe, which kills the service. Probe it once:
// when it answers, run the normal Vite build; when it does not, fall back to the
// esbuild CLI build that writes the same static bundle.
const here = path.dirname(fileURLToPath(import.meta.url));
const webRoot = path.resolve(here, '..');
const repoRoot = path.resolve(webRoot, '..');

const probe = spawnSync(
  process.execPath,
  ['--input-type=module', '-e', "import('esbuild').then((e) => e.transform('const a = 1', {})).then(() => process.exit(0), () => process.exit(3))"],
  { cwd: webRoot, stdio: 'ignore', timeout: 20000 },
);

const esbuildServiceUp = probe.status === 0;
const viteBin = path.join(repoRoot, 'node_modules', 'vite', 'bin', 'vite.js');
const standalone = path.join(webRoot, 'scripts', 'build.mjs');

const child = esbuildServiceUp
  ? spawn(process.execPath, [viteBin, 'build'], { cwd: webRoot, stdio: 'inherit' })
  : spawn(process.execPath, [standalone], { cwd: webRoot, stdio: 'inherit' });
child.on('exit', (code, signal) => {
  if (signal) process.kill(process.pid, signal);
  process.exit(code ?? 1);
});

import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// Vite shells out to an esbuild service process. Sandboxes that close child
// stdio kill that service, so this script drives the esbuild CLI directly and
// writes the same static bundle (dist/index.html + assets) for previews.
const here = path.dirname(fileURLToPath(import.meta.url));
const webRoot = path.resolve(here, '..');
const distDir = path.join(webRoot, 'dist');
const platform = `${process.platform}-${process.arch}`;
const binaryName = process.platform === 'win32' ? 'esbuild.exe' : 'esbuild';
const candidates = [
  path.join(webRoot, '..', 'node_modules', '@esbuild', platform, binaryName),
  path.join(webRoot, '..', 'node_modules', '.bin', process.platform === 'win32' ? 'esbuild.cmd' : 'esbuild'),
];
const binary = candidates.find((candidate) => fs.existsSync(candidate));
if (!binary) {
  console.error('Binary esbuild tidak ditemukan. Jalankan npm install lebih dulu.');
  process.exit(1);
}

fs.rmSync(distDir, { recursive: true, force: true });

const args = [
  path.join(webRoot, 'src', 'main.jsx'),
  '--bundle',
  '--jsx=automatic',
  '--loader:.js=jsx',
  '--loader:.jsx=jsx',
  '--loader:.tsx=tsx',
  '--loader:.css=css',
  `--outdir=${distDir}`,
  '--entry-names=assets/app',
  '--asset-names=assets/[name]-[hash]',
  '--define:process.env.NODE_ENV="production"',
  '--minify',
  '--log-level=info',
];

const child = spawn(binary, args, { stdio: ['ignore', 'inherit', 'inherit'], cwd: webRoot });
child.on('exit', (code) => {
  if (code !== 0) process.exit(code ?? 1);
  const cssPath = path.join(distDir, 'assets', 'app.css');
  const html = fs.readFileSync(path.join(webRoot, 'index.html'), 'utf8')
    .replace(
      '<script type="module" src="/src/main.jsx"></script>',
      [
        fs.existsSync(cssPath) ? '<link rel="stylesheet" href="/assets/app.css" />' : '',
        '<script type="module" src="/assets/app.js"></script>',
      ].filter(Boolean).join('\n    '),
    );
  fs.writeFileSync(path.join(distDir, 'index.html'), html, 'utf8');
  console.log('Build selesai: web/dist');
});

import { cp, mkdir, rm, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

const root = fileURLToPath(new URL('../', import.meta.url));
const output = new URL('../dist/', import.meta.url);
await rm(output, { recursive: true, force: true });
await mkdir(output, { recursive: true });

await build({
  absWorkingDir: root,
  entryPoints: ['./js/app.js'],
  outdir: 'dist/js',
  bundle: true,
  splitting: true,
  format: 'esm',
  target: ['es2022'],
  minify: true,
  treeShaking: true,
  entryNames: 'app',
  chunkNames: 'chunks/[name]-[hash]'
});

await build({
  absWorkingDir: root,
  entryPoints: ['./css/styles.css', './css/overrides.css'],
  outdir: 'dist/css',
  bundle: true,
  minify: true,
  target: ['chrome90', 'firefox90', 'safari15']
});

for (const file of ['index.html', 'favicon.svg', 'sw.js']) {
  await cp(new URL(`../${file}`, import.meta.url), new URL(`../dist/${file}`, import.meta.url));
}
for (const directory of ['data', 'materials']) {
  await cp(new URL(`../${directory}`, import.meta.url), new URL(`../dist/${directory}`, import.meta.url), { recursive: true });
}
await writeFile(new URL('../dist/.nojekyll', import.meta.url), '');
console.log('Built minified, split site to dist/');

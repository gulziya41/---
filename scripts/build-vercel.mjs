// Packages the app in Vercel's Build Output API format (.vercel/output):
// the Vite build as static files, and the Express API as one bundled function.
import fs from 'node:fs';
import { build as bundle } from 'esbuild';
import { build as viteBuild } from 'vite';

const out = '.vercel/output';
const fn = `${out}/functions/api.func`;
const writeJson = (file, value) => fs.writeFileSync(file, JSON.stringify(value, null, 2));

fs.rmSync(out, { recursive: true, force: true });
await viteBuild();
fs.cpSync('dist', `${out}/static`, { recursive: true });

fs.mkdirSync(fn, { recursive: true });
await bundle({
  stdin: {
    contents: "import { createApp } from './app.ts'; export default createApp();",
    resolveDir: process.cwd(),
  },
  outfile: `${fn}/index.mjs`,
  bundle: true,
  platform: 'node',
  target: 'node22',
  format: 'esm',
  // Local development database only; Vercel uses POSTGRES_URL
  external: ['@electric-sql/pglite'],
  // Bundled CommonJS dependencies (Express) still call require() for Node built-ins
  banner: { js: "import { createRequire } from 'node:module'; const require = createRequire(import.meta.url);" },
});
writeJson(`${fn}/.vc-config.json`, {
  runtime: 'nodejs22.x',
  handler: 'index.mjs',
  launcherType: 'Nodejs',
  shouldAddHelpers: false,
  maxDuration: 30,
  regions: ['fra1'], // Frankfurt, next to the database
});
writeJson(`${out}/config.json`, {
  version: 3,
  routes: [
    { src: '^/api(?:/.*)?$', dest: '/api' },
    { src: '^/assets/.*$', headers: { 'cache-control': 'public, max-age=31536000, immutable' }, continue: true },
    { handle: 'filesystem' },
    { src: '/.*', dest: '/index.html' },
  ],
});
console.log(`Vercel output ready in ${out}`);

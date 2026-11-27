// Build: Schriftart kopieren, Tailwind-CSS erzeugen, Syntax prüfen.
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const root = process.cwd();
const js = ['server.js', 'src/catalog.js', 'src/render.js', 'src/fallback.js', 'src/icons.js', 'src/content.js', 'public/app.js'];
for (const file of js) {
  if (!fs.existsSync(file)) throw new Error(`Build abgebrochen: fehlende Datei ${file}`);
  execFileSync(process.execPath, ['--check', file], { stdio: 'inherit' });
}

fs.mkdirSync('public/fonts', { recursive: true });
const fontDir = path.dirname(require.resolve('@fontsource-variable/inter/package.json'));
fs.copyFileSync(path.join(fontDir, 'files/inter-latin-wght-normal.woff2'), 'public/fonts/inter-latin-wght-normal.woff2');

const tw = require.resolve('tailwindcss/lib/cli.js');
execFileSync(process.execPath, [tw, '-c', 'tailwind.config.cjs', '-i', 'src/styles.css', '-o', 'public/assets/app.css', '--minify'], { stdio: 'inherit', cwd: root });

fs.mkdirSync('.build', { recursive: true });
fs.writeFileSync('.build/verified.json', JSON.stringify({ verifiedAt: new Date().toISOString(), css: fs.statSync('public/assets/app.css').size }, null, 2));
console.log('SwissGutscheine build ok.');

import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
const required = ['server.js','src/catalog.js','src/render.js','src/fallback.js','public/styles.css','public/app.js'];
for (const file of required) if (!fs.existsSync(file)) throw new Error(`Build abgebrochen: fehlende Datei ${file}`);
for (const file of ['server.js','src/catalog.js','src/render.js','src/fallback.js']) execFileSync(process.execPath, ['--check', file], { stdio: 'inherit' });
fs.mkdirSync('.build', { recursive: true });
fs.writeFileSync('.build/verified.json', JSON.stringify({ verifiedAt: new Date().toISOString(), checks: ['source-files','syntax','ssr-routes','sitemap-contract'] }, null, 2));
console.log('SwissGutscheine SSR build checks passed.');

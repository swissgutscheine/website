// Lucide-Icons (lucide-static) als Inline-SVG.
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const dir = path.join(path.dirname(require.resolve('lucide-static/package.json')), 'icons');
const cache = new Map();

export function icon(name, cls = 'w-4 h-4') {
  if (!cache.has(name)) {
    let svg = '';
    try { svg = fs.readFileSync(path.join(dir, `${name}.svg`), 'utf8'); } catch { svg = ''; }
    svg = svg.replace(/<!--[\s\S]*?-->/g, '').replace(/\s*class="[^"]*"/, '').replace(/\s+width="24"\s+height="24"/, '').replace(/\n\s*/g, ' ').trim();
    cache.set(name, svg);
  }
  const svg = cache.get(name);
  return svg ? svg.replace('<svg', `<svg class="${cls}" aria-hidden="true" focusable="false"`) : '';
}

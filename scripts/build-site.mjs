// Builds the live site: copies the v6 page and the files it loads into dist/.
// Only what is listed here is published. v6/lab and v6/README.md stay in the repo, never on the web.
import { cpSync, existsSync, mkdirSync, readdirSync, rmSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const SRC = join(ROOT, 'v6');
const OUT = join(ROOT, 'dist');
const PUBLISH = ['index.html', '404.html', 'site.css', 'site.js', 'frames.js', 'og.jpg', 'vendor', 'assets'];

const missing = PUBLISH.filter((f) => !existsSync(join(SRC, f)));
if (missing.length) {
  console.error('build-site: missing in v6/: ' + missing.join(', '));
  process.exit(1);
}
rmSync(OUT, { recursive: true, force: true });
mkdirSync(OUT, { recursive: true });
for (const f of PUBLISH) cpSync(join(SRC, f), join(OUT, f), { recursive: true });

let n = 0, bytes = 0;
const walk = (d) => readdirSync(d).forEach((x) => {
  const p = join(d, x), s = statSync(p);
  if (s.isDirectory()) walk(p); else { n++; bytes += s.size; }
});
walk(OUT);
console.log(`build-site: ${n} files, ${(bytes / 1048576).toFixed(1)} MB in dist/`);

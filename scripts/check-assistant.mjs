#!/usr/bin/env node
/**
 * Checks what the chat assistant is told, by building its real system prompt.
 *
 *   npm run check:assistant            # checks, prints sizes
 *   npm run check:assistant -- --print # also prints the English prompt
 *
 * Fails (exit 1) when:
 *  - a system in src/data/systems.ts is missing from the prompt,
 *  - the prompt's count line disagrees with the data,
 *  - the prompt contains a web address outside the public allowlist
 *    (internal service URLs must never reach a visitor).
 */
import { build } from 'esbuild';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { pathToFileURL, fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dir = mkdtempSync(path.join(tmpdir(), 'gk-assistant-'));
const out = path.join(dir, 'ctx.mjs');
const entry = path.join(dir, 'entry.ts');

// One bundle exposing both the prompt builder and the data it should contain.
await import('node:fs').then(({ writeFileSync }) =>
  writeFileSync(
    entry,
    [
      `export { buildSystemPrompt } from ${JSON.stringify(path.join(root, 'netlify/functions/_chatContext.ts'))};`,
      `export { systemGroups } from ${JSON.stringify(path.join(root, 'src/data/systems.ts'))};`,
    ].join('\n'),
  ),
);
await build({ entryPoints: [entry], bundle: true, format: 'esm', platform: 'node', outfile: out, logLevel: 'error' });
const { buildSystemPrompt, systemGroups } = await import(pathToFileURL(out).href);
rmSync(dir, { recursive: true, force: true });

const ALLOWED_HOSTS = new Set([
  'gudjonkristjansson.com', 'www.gudjonkristjansson.com', 'linkedin.com', 'www.linkedin.com',
  'github.com', 'huggingface.co', 'icelandia.com', 'www.icelandia.com', 'flybus.is', 'www.flybus.is',
  'dive.is', 'www.dive.is',
]);

const problems = [];
for (const language of ['en', 'is']) {
  const prompt = buildSystemPrompt({ language });
  const items = systemGroups.flatMap((g) => g.items);
  for (const s of items) {
    if (!prompt.includes(`  - ${s.name}: ${s.text}`)) problems.push(`[${language}] system missing from the prompt: ${s.name}`);
  }
  for (const g of systemGroups) {
    if (!prompt.includes(`- ${g.label} (${g.items.length}): ${g.blurb}`)) problems.push(`[${language}] group heading missing or miscounted: ${g.label}`);
  }
  const live = items.filter((s) => !s.paused).length;
  const countLine = `${items.length} systems built at Icelandia: ${live} running today, ${items.length - live} paused.`;
  if (!prompt.includes(countLine)) problems.push(`[${language}] count line missing; expected "${countLine}"`);
  for (const m of prompt.matchAll(/https?:\/\/([^/\s)]+)/g)) {
    const host = m[1].replace(/[.,;:!?]+$/, '').toLowerCase(); // a sentence's full stop is not part of the host
    if (!ALLOWED_HOSTS.has(host)) problems.push(`[${language}] web address not on the public allowlist: ${m[0]}`);
  }
  if (/azurewebsites\.net/i.test(prompt.replace(/anything \*\.azurewebsites\.net for company services/, ''))) {
    problems.push(`[${language}] mentions an azurewebsites.net host`);
  }
  if (language === 'en') {
    console.log(`prompt: ${prompt.length} characters (~${Math.round(prompt.length / 4)} tokens), ${items.length} systems in ${systemGroups.length} groups`);
    if (process.argv.includes('--print')) console.log('\n' + prompt + '\n');
  }
}

if (problems.length) {
  console.error(problems.map((p) => 'FAIL  ' + p).join('\n'));
  process.exitCode = 1;
} else {
  console.log('assistant context: all checks passed');
}

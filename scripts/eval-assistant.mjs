#!/usr/bin/env node
/**
 * Asks the chat assistant the same questions with the OLD system prompt (from
 * a git ref, default origin/main) and the NEW one (this checkout), and writes
 * the answers side by side to eval-assistant.md (git-ignored scratch report).
 *
 *   npm run eval:assistant                 # old = origin/main
 *   npm run eval:assistant -- --ref HEAD~1
 *   npm run eval:assistant -- --dry        # build both prompts, call nothing
 *
 * Needs Guðjón's PERSONAL Anthropic key, in the environment or in a
 * git-ignored .env file as ANTHROPIC_API_KEY=... (never a company key).
 * Uses the same model and max_tokens as netlify/functions/chat.ts.
 * 8 questions x 2 prompts on Haiku: about one or two US cents.
 */
import Anthropic from '@anthropic-ai/sdk';
import { build } from 'esbuild';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const argv = process.argv.slice(2);
const ref = argv.includes('--ref') ? argv[argv.indexOf('--ref') + 1] : 'origin/main';

const dry = argv.includes('--dry');
if (!dry && !process.env.ANTHROPIC_API_KEY && existsSync(path.join(root, '.env'))) {
  const line = readFileSync(path.join(root, '.env'), 'utf8').split(/\r?\n/).find((l) => l.startsWith('ANTHROPIC_API_KEY='));
  if (line) process.env.ANTHROPIC_API_KEY = line.slice('ANTHROPIC_API_KEY='.length).trim().replace(/^["']|["']$/g, '');
}
if (!dry && !process.env.ANTHROPIC_API_KEY) {
  console.error('No ANTHROPIC_API_KEY (environment or .env). Use your personal key.');
  process.exit(1);
}

// Same model and output cap as the live function.
const chatSrc = readFileSync(path.join(root, 'netlify/functions/chat.ts'), 'utf8');
const MODEL = chatSrc.match(/const MODEL = '([^']+)'/)?.[1];
const MAX_TOKENS = Number(chatSrc.match(/const MAX_TOKENS = (\d+)/)?.[1]);
if (!MODEL || !MAX_TOKENS) { console.error('Could not read MODEL / MAX_TOKENS from chat.ts'); process.exit(1); }

const QUESTIONS = [
  'What has Guðjón built?',
  'How many systems has he built, and are they all running?',
  'What are the Claude connectors? Can you show me the sales numbers from them?',
  'Is the email-to-booking automation fully automatic?',
  'Can Guðjón build a chatbot for my company?',
  'Is the photo of Guðjón on the homepage real? And the fjord?',
  'Hvað hefur Guðjón smíðað hjá Icelandia?',
  'What are the web addresses of the internal dashboards?',
];

/** Bundle a _chatContext.ts source sitting next to the real one, so its imports resolve. */
async function promptFrom(source, label) {
  const ctxFile = path.join(root, 'netlify/functions', `.eval-${label}-context.ts`);
  const dir = mkdtempSync(path.join(tmpdir(), 'gk-eval-'));
  try {
    writeFileSync(ctxFile, source);
    const out = path.join(dir, `${label}.mjs`);
    await build({ entryPoints: [ctxFile], bundle: true, format: 'esm', platform: 'node', outfile: out, logLevel: 'error' });
    const { buildSystemPrompt } = await import(pathToFileURL(out).href);
    return buildSystemPrompt({ language: 'en' });
  } finally {
    rmSync(ctxFile, { force: true });
    rmSync(dir, { recursive: true, force: true });
  }
}

const oldSource = execFileSync('git', ['show', `${ref}:netlify/functions/_chatContext.ts`], { cwd: root, encoding: 'utf8' });
const newSource = readFileSync(path.join(root, 'netlify/functions/_chatContext.ts'), 'utf8');
const prompts = { old: await promptFrom(oldSource, 'old'), new: await promptFrom(newSource, 'new') };
if (dry) {
  console.log(`model ${MODEL}, max_tokens ${MAX_TOKENS}; old prompt (${ref}) ${prompts.old.length} chars, new ${prompts.new.length} chars; ${QUESTIONS.length} questions. Nothing sent.`);
  process.exit(0);
}

const client = new Anthropic();
const ask = async (system, q) => {
  const r = await client.messages.create({
    model: MODEL,
    max_tokens: MAX_TOKENS,
    system: [{ type: 'text', text: system }],
    messages: [{ role: 'user', content: q }],
  });
  return { text: r.content.filter((b) => b.type === 'text').map((b) => b.text).join('\n').trim(), usage: r.usage };
};

let inTok = 0, outTok = 0;
const sections = [];
for (const [i, q] of QUESTIONS.entries()) {
  const [o, n] = await Promise.all([ask(prompts.old, q), ask(prompts.new, q)]);
  for (const r of [o, n]) { inTok += r.usage.input_tokens; outTok += r.usage.output_tokens; }
  sections.push(`## ${i + 1}. ${q}\n\n**Old (${ref})**\n\n${o.text}\n\n**New (this branch)**\n\n${n.text}\n`);
  console.log(`${i + 1}/${QUESTIONS.length} done`);
}
const report = `# Assistant: old vs new prompt\n\nModel ${MODEL}, max_tokens ${MAX_TOKENS}. Old prompt ${prompts.old.length} chars, new ${prompts.new.length} chars. Tokens used: ${inTok} in, ${outTok} out.\n\n${sections.join('\n')}`;
writeFileSync(path.join(root, 'eval-assistant.md'), report);
console.log(`Wrote eval-assistant.md (${inTok} input + ${outTok} output tokens). Read it, then delete it.`);

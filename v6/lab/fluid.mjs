// How fluid is the day time-lapse while someone scrolls through it? Per display frame, on the real GPU:
//   lag    = frames between the position the scroll asks for and the picture on screen
//   stuck  = display frames where the scroll moved on but the picture did not
//   jump   = the biggest step the picture made in one display frame
//   frame times of the page itself
//   node lab/fluid.mjs [port] [mode: frames|seek] [w] [h] [dsf]
import { createRequire } from "node:module";
const require = createRequire("C:/dev/scrollcraft/builds/gudjon-hud/package.json");
const { chromium } = require("playwright-core");
const [port = "4530", mode = "frames", w = "1440", h = "900", dsf = "1"] = process.argv.slice(2);
const b = await chromium.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true,
  args: ["--use-angle=d3d11", "--ignore-gpu-blocklist", "--force_high_performance_gpu", "--autoplay-policy=no-user-gesture-required"] });
const ctx = await b.newContext({ viewport: { width: +w, height: +h }, deviceScaleFactor: +dsf });
const p = await ctx.newPage();
const errs = [];
p.on("console", (m) => { if (m.type() === "error") errs.push(m.text()); });
p.on("pageerror", (e) => errs.push(String(e)));
await p.goto(`http://127.0.0.1:${port}/index.html${mode === "seek" ? "?cyc=seek" : ""}`, { waitUntil: "networkidle" });
const want = mode === "seek" ? "seek" : "frames";
try { await p.waitForFunction((m) => window.__site && window.__site.cycMode() === m, want, { timeout: 30000 }); }
catch { console.log("mode never became", want, "- got", await p.evaluate(() => window.__site.cycMode() + " " + window.__site.cycWhy())); await b.close(); process.exit(1); }
const M = await p.evaluate(() => window.__site.M());
await p.mouse.move(700, 450);

async function run(name, step, gap, dir) {
  const from = dir > 0 ? M.cycle0 - 0.12 : M.cycle0 + M.cycleSpan + 0.12;
  await p.evaluate((v) => window.__site.go(v), from);
  await p.waitForTimeout(900);
  await p.evaluate(() => { const id = (window.__run = (window.__run || 0) + 1), log = (window.__log = []); let l = performance.now(); const f = (t) => { if (window.__run !== id) return; const q = window.__site.cycProbe(); log.push([t - l, q[0], q[1]]); l = t; requestAnimationFrame(f); }; requestAnimationFrame(f); });
  const dist = (M.cycleSpan + 0.24) * +h;
  for (let y = 0; y < dist; y += step) { await p.mouse.wheel(0, dir * step); await p.waitForTimeout(gap); }
  await p.waitForTimeout(1500);
  const log = await p.evaluate(() => { window.__run++; return window.__log; });
  const ft = log.slice(3).map((r) => r[0]).sort((a, c) => a - c), q = (a, k) => a[Math.floor(k * (a.length - 1))];
  let moving = 0, stuck = 0, jump = 0; const lag = [];
  for (let i = 4; i < log.length; i++) {
    const [, wnt, shown] = log[i], [, pw, ps] = log[i - 1];
    if (!(shown >= 0) || !(wnt > 0.5)) continue;
    lag.push(Math.abs(wnt - shown));
    if (Math.abs(wnt - pw) > 0.05) { moving++; if (Math.abs(shown - ps) < 1e-4) stuck++; }
    jump = Math.max(jump, Math.abs(shown - ps));
  }
  lag.sort((a, c) => a - c);
  const r = (x) => +x.toFixed(1);
  console.log(`${mode.padEnd(6)} ${name.padEnd(22)} frames ${ft.length}  frame ms p50 ${r(q(ft, 0.5))} p95 ${r(q(ft, 0.95))} p99 ${r(q(ft, 0.99))} >20ms ${ft.filter((x) => x > 20).length}` +
    `  | lag frames p50 ${r(q(lag, 0.5))} p95 ${r(q(lag, 0.95))} max ${r(lag[lag.length - 1] || 0)}  stuck ${stuck}/${moving} (${moving ? Math.round(100 * stuck / moving) : 0}%)  biggest step ${r(jump)}`);
}
await run("trackpad down", 14, 16, 1);
await run("wheel notches down", 100, 110, 1);
await run("trackpad up", 14, 16, -1);
const extra = await p.evaluate(() => ({ mode: window.__site.cycMode(), why: window.__site.cycWhy(), q: window.__site.q() }));
console.log(JSON.stringify(extra), errs.length ? "ERRORS: " + errs.join(" | ") : "0 console errors");
await b.close();

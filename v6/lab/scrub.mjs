// Scroll through the time-lapse with the wheel like a person and count how many video frames arrive.
import { createRequire } from "node:module";
const require = createRequire("C:/dev/scrollcraft/builds/gudjon-hud/package.json");
const { chromium } = require("playwright-core");
const [port = "4530", w = "1440", h = "900", step = "60", gap = "40"] = process.argv.slice(2);
const b = await chromium.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true, args: ["--use-angle=d3d11", "--ignore-gpu-blocklist", "--force_high_performance_gpu"] });
const p = await b.newPage({ viewport: { width: +w, height: +h } });
await p.goto(`http://127.0.0.1:${port}/index.html`, { waitUntil: "networkidle" });
await p.waitForFunction(() => window.__site && window.__site.cyc(), null, { timeout: 30000 });
const M = await p.evaluate(() => window.__site.M());
await p.evaluate((v) => window.__site.go(v), M.cycle0 - 0.1);
await p.waitForTimeout(800);
await p.evaluate(() => { window.__ft = []; let l = performance.now(); const f = (t) => { window.__ft.push(t - l); l = t; requestAnimationFrame(f); }; requestAnimationFrame(f); });
const n0 = await p.evaluate(() => window.__site.cycN()), t0 = Date.now();
await p.mouse.move(700, 450);
const dist = (M.cycleSpan + 0.2) * +h;
for (let y = 0; y < dist; y += +step) { await p.mouse.wheel(0, +step); await p.waitForTimeout(+gap); }
await p.waitForTimeout(1200);
const secs = (Date.now() - t0) / 1000, n1 = await p.evaluate(() => window.__site.cycN());
const r = await p.evaluate(() => { const a = window.__ft.slice(3).sort((x, y) => x - y); const q = (k) => a[Math.floor(k * (a.length - 1))]; return { p50: q(0.5), p95: q(0.95), over33: a.filter((x) => x > 33).length }; });
console.log(`scroll ${step}px every ${gap}ms over ${secs.toFixed(1)} s: ${n1 - n0} video frames shown (${((n1 - n0) / secs).toFixed(0)}/s), frame times ${JSON.stringify(r, (k, v) => typeof v === "number" ? +v.toFixed(1) : v)}`);
await b.close();

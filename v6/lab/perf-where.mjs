// Frame times while a person scrolls the whole page with the wheel, on the real GPU with vsync.
import { createRequire } from "node:module";
const require = createRequire("C:/dev/scrollcraft/builds/gudjon-hud/package.json");
const { chromium } = require("playwright-core");
const [port = "4530", w = "1440", h = "900", dsf = "1"] = process.argv.slice(2);
const b = await chromium.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true, args: ["--use-angle=d3d11", "--ignore-gpu-blocklist", "--force_high_performance_gpu", "--autoplay-policy=no-user-gesture-required"] });
const ctx = await b.newContext({ viewport: { width: +w, height: +h }, deviceScaleFactor: +dsf });
const p = await ctx.newPage();
await p.goto(`http://127.0.0.1:${port}/index.html`, { waitUntil: "networkidle" });
await p.waitForTimeout(3000);
await p.evaluate(() => { window.__ft = []; let l = performance.now(); const f = (t) => { window.__ft.push([t - l, window.__site.y() / innerHeight]); l = t; requestAnimationFrame(f); }; requestAnimationFrame(f); });
const H = await p.evaluate(() => document.documentElement.scrollHeight - innerHeight);
await p.mouse.move(700, 450);
const steps = Math.ceil(H / 100);
for (let i = 0; i < steps; i++) { await p.mouse.wheel(0, 100); await p.waitForTimeout(40); }
await p.waitForTimeout(1500);
const r = await p.evaluate(() => { const L = window.__ft.slice(5).filter((r) => r[0] > 25).map((r) => r[0].toFixed(0) + "@" + r[1].toFixed(2)); const a = window.__ft.slice(5).map((r) => r[0]).sort((x, y) => x - y); const q = (k) => a[Math.floor(k * (a.length - 1))]; return { frames: a.length, p50: q(0.5), p95: q(0.95), p99: q(0.99), over33: a.filter((x) => x > 33).length, q: window.__site.q(), long: L.join(" ") }; });
console.log(`${w}x${h}@${dsf}`, JSON.stringify(r, (k, v) => typeof v === "number" ? +v.toFixed(1) : v));
await b.close();

// Walk the page at chosen scroll positions (in screens) and screenshot each, on the real GPU.
//   node lab/walk.mjs <port> [desk|phone] [outdir]
import { createRequire } from "node:module";
import { mkdirSync } from "node:fs";
const require = createRequire("C:/dev/scrollcraft/builds/gudjon-hud/package.json");
const { chromium } = require("playwright-core");
const [port = "4530", mode = "desk", out = `lab/walk-${mode}`] = process.argv.slice(2);
mkdirSync(out, { recursive: true });
const vp = mode === "phone" ? { width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true } : { width: 1440, height: 900, deviceScaleFactor: 1 };
const b = await chromium.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true, args: ["--use-angle=d3d11", "--ignore-gpu-blocklist", "--force_high_performance_gpu", "--autoplay-policy=no-user-gesture-required"] });
const ctx = await b.newContext({ viewport: { width: vp.width, height: vp.height }, deviceScaleFactor: vp.deviceScaleFactor, isMobile: !!vp.isMobile, hasTouch: !!vp.hasTouch });
const p = await ctx.newPage(); const errs = [];
p.on("console", (m) => { if (m.type() === "error" || m.type() === "warning") errs.push(m.type() + ": " + m.text().slice(0, 200)); });
p.on("pageerror", (e) => errs.push("pageerror: " + String(e).slice(0, 200)));
await p.goto(`http://127.0.0.1:${port}/index.html`, { waitUntil: "networkidle" });
await p.waitForFunction(() => window.__site && document.documentElement.classList.contains("is-ready"));
await p.waitForTimeout(3500);
await p.waitForFunction(() => ["frames", "seek"].includes(window.__site.cycMode()), null, { timeout: 30000 }).catch(() => console.log('time-lapse NOT loaded'));
const M = await p.evaluate(() => window.__site.M());
console.log("marks", JSON.stringify(M, (k, v) => typeof v === "number" ? +v.toFixed(2) : v));
const g0 = M.groups0, st = M.groupStep;
const stops = [
  ["00-hero", 0], ["01-leaving", 0.5], ["02-dusk", M.n0 - 0.05], ["03-turnA", M.n0 + 0.25], ["04-opening", M.n0 + 0.55],
  ["05-opened", M.n0 + 0.9], ["06-morning", M.cycle0 + M.cycleSpan * 0.1], ["07-noon", M.cycle0 + M.cycleSpan * 0.2], ["08-afternoon", M.cycle0 + M.cycleSpan * 0.3],
  ["08a-sunset", M.cycle0 + M.cycleSpan * 0.4], ["08b-dusk", M.cycle0 + M.cycleSpan * 0.5], ["08c-night", M.cycle0 + M.cycleSpan * 0.6],
  ["08d-dawn", M.cycle0 + M.cycleSpan * 0.7], ["08e-sunrise", M.cycle0 + M.cycleSpan * 0.8], ["08f-midnight", M.cycle0 + M.cycleSpan * 0.97], ["08g-scan", M.scan[0] + 0.25], ["09-rising", M.win[0] + 0.2],
  ["10-g0", g0 + st * 0.5], ["11-g1", g0 + st * 1.5], ["12-g4", g0 + st * 4.5], ["13-help", M.help + 0.1], ["14-help2", M.help + 0.75],
  ["15-dawn", M.about - 0.4], ["16-about", M.about + 0.05], ["17-contact-in", M.contact - 0.45], ["18-contact", M.contact],
];
for (const [name, ys] of stops) {
  await p.evaluate((v) => window.__site.go(v), ys);
  await p.waitForTimeout(1100);
  await p.screenshot({ path: `${out}/${name}.png` });
}
console.log("video", await p.evaluate(() => window.__site.video()), "quality", await p.evaluate(() => window.__site.q()), "h-overflow", await p.evaluate(() => document.documentElement.scrollWidth - innerWidth));
console.log("errors", errs.length, errs.slice(0, 6).join(" | "));
await b.close();

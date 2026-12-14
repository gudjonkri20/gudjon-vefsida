// Long animation frames (Chrome's LoAF API) while scrolling the page: what ran in each one.
import { createRequire } from "node:module";
const require = createRequire("C:/dev/scrollcraft/builds/gudjon-hud/package.json");
const { chromium } = require("playwright-core");
const [port = "4530", from = "0", to = "99", gap = "40"] = process.argv.slice(2);
const b = await chromium.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true, args: ["--use-angle=d3d11", "--ignore-gpu-blocklist", "--force_high_performance_gpu", "--autoplay-policy=no-user-gesture-required", ...(process.env.GPURASTER ? ["--enable-gpu-rasterization"] : [])] });
const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
const QS = process.env.QS || "", CSS = process.env.CSS || "";
await p.goto(`http://127.0.0.1:${port}/index.html${QS}`, { waitUntil: "networkidle" });
if (CSS) await p.addStyleTag({ content: CSS });
await p.waitForTimeout(3000);
await p.evaluate(() => { window.__ys = []; const r = (t) => { window.__ys.push([t, window.__site.y() / innerHeight]); requestAnimationFrame(r); }; requestAnimationFrame(r); window.__yAt = (t) => { const a = window.__ys; let k = 0; while (k < a.length - 1 && a[k + 1][0] <= t) k++; return a.length ? +a[k][1].toFixed(3) : -1; }; window.__lo = []; new PerformanceObserver((l) => l.getEntries().forEach((e) => window.__lo.push({ pass: window.__pass, y: window.__yAt(e.startTime), dur: Math.round(e.duration), block: Math.round(e.blockingDuration), render: Math.round(e.duration - (e.renderStart - e.startTime)), style: Math.round(e.renderStart ? e.startTime + e.duration - e.styleAndLayoutStart : 0), scripts: e.scripts.map((s) => `${s.invoker}|${(s.sourceFunctionName || "")}|${(s.sourceURL || "").split("/").pop()}:${s.sourceCharPosition} ${Math.round(s.duration)}ms`) }))).observe({ type: "long-animation-frame", buffered: false }); });
const H = await p.evaluate(() => document.documentElement.scrollHeight - innerHeight);
await p.mouse.move(700, 450);
const passes = +(process.env.PASSES || 1);
for (let pass = 1; pass <= passes; pass++) {
  await p.evaluate((n) => { window.__pass = n; }, pass);
  for (let i = 0; i < Math.ceil(H / 100); i++) { await p.mouse.wheel(0, 100); await p.waitForTimeout(+gap); }
  await p.waitForTimeout(1500);
  if (pass < passes) { await p.evaluate(() => window.__site.go(0)); await p.waitForTimeout(1500); }
}
const lo = await p.evaluate(([a, z]) => window.__lo.filter((e) => e.y >= +a && e.y <= +z), [from, to]);
for (const e of lo) console.log(JSON.stringify(e));
await b.close();

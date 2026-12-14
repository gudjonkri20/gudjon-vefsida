import { createRequire } from "node:module";
const require = createRequire("C:/dev/scrollcraft/builds/gudjon-hud/package.json");
const { chromium } = require("playwright-core");
const b = await chromium.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true, args: ["--use-angle=d3d11", "--ignore-gpu-blocklist", "--force_high_performance_gpu"] });
const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
await p.goto("http://127.0.0.1:4530/index.html?cyc=seek", { waitUntil: "networkidle" });
await p.waitForFunction(() => window.__site.cycMode() === "seek", null, { timeout: 30000 });
const M = await p.evaluate(() => window.__site.M());
await p.evaluate((v) => window.__site.go(v), M.cycle0 - 0.12); await p.waitForTimeout(900);
await p.mouse.move(700, 450);
const t0 = Date.now();
for (let y = 0; y < 1.84 * 900; y += 14) { await p.mouse.wheel(0, 14); await p.waitForTimeout(16); }
console.log("scroll took", Date.now() - t0, "ms; seeks done", await p.evaluate(() => window.__site.cycN()), "probe", await p.evaluate(() => window.__site.cycProbe()));
await b.close();

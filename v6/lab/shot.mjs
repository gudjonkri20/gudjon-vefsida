// Screenshot the route pages on the real GPU after their intro has played.
//   node lab/shot.mjs <port> <page...>
import { createRequire } from "node:module";
const require = createRequire("C:/dev/scrollcraft/builds/gudjon-hud/package.json");
const { chromium } = require("playwright-core");
const [port, ...pages] = process.argv.slice(2);
const b = await chromium.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true, args: ["--use-angle=d3d11", "--ignore-gpu-blocklist", "--force_high_performance_gpu"] });
for (const name of pages) {
  for (const [tag, vp] of [["desk", { width: 1440, height: 900 }], ["phone", { width: 390, height: 844, isMobile: true, deviceScaleFactor: 2 }]]) {
    const ctx = await b.newContext({ viewport: { width: vp.width, height: vp.height }, deviceScaleFactor: vp.deviceScaleFactor || 1, isMobile: !!vp.isMobile });
    const p = await ctx.newPage(); const errs = [];
    p.on("console", (m) => { if (m.type() === "error") errs.push(m.text().slice(0, 160)); });
    p.on("pageerror", (e) => errs.push(String(e).slice(0, 160)));
    await p.goto(`http://127.0.0.1:${port}/${name}.html`, { waitUntil: "networkidle" });
    await p.evaluate(() => document.fonts.ready);
    await p.waitForTimeout(4200);
    await p.screenshot({ path: `lab/${name}-${tag}.png` });
    const over = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    console.log(name, tag, "errors", errs.length, errs.join(" | "), "h-overflow", over);
    await ctx.close();
  }
}
await b.close();

import { createRequire } from "node:module";
const require = createRequire("C:/dev/scrollcraft/builds/gudjon-hud/package.json");
const { chromium } = require("playwright-core");
for (const extra of [[], ["--enable-gpu-rasterization"]]) {
  const b = await chromium.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true, args: ["--use-angle=d3d11", "--ignore-gpu-blocklist", "--force_high_performance_gpu", ...extra] });
  const p = await b.newPage(); await p.goto("chrome://gpu"); await p.waitForTimeout(1500);
  const t = await p.evaluate(() => { const r = []; const walk = (n) => { if (n.shadowRoot) walk(n.shadowRoot); n.childNodes.forEach(walk); if (n.nodeType === 3 && /Rasterization|Video Decode|WebGL:|Compositing/.test(n.textContent)) r.push(n.textContent.trim() + " " + (n.parentElement && n.parentElement.nextElementSibling ? n.parentElement.nextElementSibling.textContent.trim() : "")); }; walk(document); return r.slice(0, 8); });
  console.log(extra.join(" ") || "(default)", JSON.stringify(t)); await b.close();
}

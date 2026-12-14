#!/usr/bin/env node
/**
 * Local preview with the chat endpoint the page expects at /api/chat.
 *
 *   node lab/dev.mjs --port 4511                # /api/chat forwarded to the live Netlify function
 *   node lab/dev.mjs --port 4511 --api mock     # /api/chat answers with a labelled local mock
 *
 * Why not call the live function from the page directly: its replies carry no
 * CORS header, so a page on localhost cannot read them. On his own domain the
 * page and the function share an origin and no forwarding is needed.
 *
 * The mock exists only to exercise the chat UI. Every mock answer starts with
 * "(Local mock" so a screenshot of it cannot pass for the real assistant.
 * Test hooks: a question containing #429, #503 or #502 returns that error the
 * way the live function does; #slow streams slowly; #empty ends with nothing.
 *
 * Binds 127.0.0.1 only. Serves files under the build folder only.
 */
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const argv = process.argv.slice(2);
const arg = (n, d) => { const i = argv.indexOf(n); return i > -1 && argv[i + 1] ? argv[i + 1] : d; };
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const BASE = ROOT + path.sep;
const PORT = parseInt(arg("--port", "4511"), 10);
const API = arg("--api", "proxy");
const LIVE = "https://gudjonkristjansson.netlify.app/api/chat";

const TYPES = {
  ".html": "text/html; charset=utf-8", ".css": "text/css; charset=utf-8", ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8", ".json": "application/json", ".webp": "image/webp", ".png": "image/png",
  ".jpg": "image/jpeg", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".glb": "model/gltf-binary",
};

const sendJson = (res, status, body) => { res.writeHead(status, { "content-type": "application/json", "cache-control": "no-store" }); res.end(JSON.stringify(body)); };
const readBody = (req) => new Promise((ok, bad) => { let s = ""; req.on("data", (c) => { s += c; if (s.length > 100_000) req.destroy(); }); req.on("end", () => ok(s)); req.on("error", bad); });
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

const MOCK = [
  "(Local mock answer, not the real assistant.) ",
  "Guðjón is the **AI Specialist at Icelandia**, a Reykjavík travel company. He has built around two dozen systems there, among them:\n\n",
  "- customer assistants on three websites\n- Claude connectors so staff can ask company data in plain language\n- automations that turn partner emails into checked bookings\n\n",
  "He offers advice and training, not implementation work. The quickest way to reach him is gudjonk6@gmail.com.",
];

async function mock(req, res) {
  if (req.method === "GET") return sendJson(res, 200, { online: true });
  if (req.method !== "POST") return sendJson(res, 405, { error: "method_not_allowed" });
  let body;
  try { body = JSON.parse(await readBody(req)); } catch { return sendJson(res, 400, { error: "invalid_json" }); }
  const last = String(body?.messages?.at?.(-1)?.content ?? "");
  if (last.includes("#429")) return sendJson(res, 429, { error: "rate_limited", message: "You've hit the rate limit for this hour. Please come back later or email gudjonk6@gmail.com directly." });
  if (last.includes("#503")) return sendJson(res, 503, { error: "offline", message: "AI is offline right now. Email gudjonk6@gmail.com directly and Guðjón will get back to you." });
  if (last.includes("#502") || last.includes("#empty")) return sendJson(res, 502, { error: "upstream_error", message: "Something went wrong on the AI side. Try again, or email gudjonk6@gmail.com directly." });
  await wait(700);
  res.writeHead(200, { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store" });
  const step = last.includes("#slow") ? 160 : 28;
  for (const part of MOCK) for (const word of part.split(/(?<= )/)) { if (res.destroyed) return; res.write(word); await wait(step); }
  res.end();
}

async function proxy(req, res) {
  const init = { method: req.method, headers: { "content-type": req.headers["content-type"] || "application/json" } };
  if (req.method === "POST") init.body = await readBody(req);
  let r;
  try { r = await fetch(LIVE, init); } catch (e) { return sendJson(res, 502, { error: "proxy_failed", message: String(e.message || e) }); }
  res.writeHead(r.status, { "content-type": r.headers.get("content-type") || "application/octet-stream", "cache-control": "no-store" });
  if (!r.body) return res.end();
  const reader = r.body.getReader();
  req.on("close", () => reader.cancel().catch(() => {}));
  for (;;) { const { value, done } = await reader.read(); if (done) break; res.write(value); }
  res.end();
}

http.createServer(async (req, res) => {
  let url;
  try { url = decodeURIComponent(req.url.split("?")[0]); } catch { res.writeHead(400).end("bad request"); return; }
  if (url === "/api/chat") {
    try { return await (API === "mock" ? mock(req, res) : proxy(req, res)); }
    catch (e) { if (!res.headersSent) sendJson(res, 500, { error: "dev_server", message: String(e.message || e) }); else res.end(); return; }
  }
  let file = path.join(ROOT, url === "/" ? "/index.html" : url);
  if (file !== ROOT && !file.startsWith(BASE)) { res.writeHead(403).end("forbidden"); return; }
  if (fs.existsSync(file) && fs.statSync(file).isDirectory()) file = path.join(file, "index.html");
  if (!fs.existsSync(file)) { res.writeHead(404).end("not found"); return; }
  const stat = fs.statSync(file);
  const type = TYPES[path.extname(file).toLowerCase()] || "application/octet-stream";
  // Range requests: a browser can only seek inside a video (the scrubbed clip)
  // when the server answers 206 with the asked-for bytes.
  const m = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range || "");
  if (m && (m[1] || m[2])) {
    let start = m[1] ? +m[1] : stat.size - +m[2];
    let end = m[1] && m[2] ? +m[2] : stat.size - 1;
    if (start >= stat.size || start > end) { res.writeHead(416, { "content-range": `bytes */${stat.size}` }).end(); return; }
    end = Math.min(end, stat.size - 1);
    res.writeHead(206, { "content-type": type, "content-length": end - start + 1, "content-range": `bytes ${start}-${end}/${stat.size}`, "accept-ranges": "bytes", "cache-control": "no-store" });
    fs.createReadStream(file, { start, end }).pipe(res);
    return;
  }
  res.writeHead(200, { "content-type": type, "content-length": stat.size, "accept-ranges": "bytes", "cache-control": "no-store" });
  fs.createReadStream(file).pipe(res);
}).listen(PORT, "127.0.0.1", () => console.log(`dev server http://127.0.0.1:${PORT}  root=${ROOT}  /api/chat=${API === "mock" ? "MOCK" : "live " + LIVE}`));

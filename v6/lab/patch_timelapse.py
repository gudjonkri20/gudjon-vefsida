"""The day as one real time-lapse (five first/last-frame Kling clips joined), scrubbed by scroll under the
headline. The relit stills stay as the fallback until the clip has loaded. Anchors counted before writing."""
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent

EDITS = {
    "site.js": [
        ("uniform sampler2D uTex, uScan, uL0, uL1, uL2, uL3; uniform float uScanX, uScanA; uniform vec4 uW;\n",
         "uniform sampler2D uTex, uScan, uL0, uL1, uL2, uL3, uCycT; uniform float uScanX, uScanA, uCyc; uniform vec4 uW;\n"),
        ("""    c = c*(1.0-sw) + l;
  }
  return c;
}""",
         """    c = c*(1.0-sw) + l;
  }
  if (uCyc > 0.001) {
    // the day as one time-lapse, scrubbed by scroll; the open water keeps a real-time ripple of its own
    float water = (1.0-smoothstep(0.285, 0.296, st.y))*(1.0-texture2D(uScan, st).g);
    vec2 sr = st + water*vec2(0.0009*sin(st.y*820.0+uT*1.5)+0.0005*sin(st.x*260.0-uT*0.9), 0.0003*sin(st.x*400.0+uT*1.2));
    c = mix(c, texture2D(uCycT, sr).rgb, uCyc);
  }
  return c;
}"""),
        ("'uL0', 'uL1', 'uL2', 'uL3', 'uW'].forEach", "'uL0', 'uL1', 'uL2', 'uL3', 'uW', 'uCycT', 'uCyc'].forEach"),
        ("    G.loadLights = () => G.lights.forEach(({ n, t, i }) => {",
         """    // the day as one time-lapse: held in memory (no range requests while scrubbing), seeked by scroll
    const ctex = gl.createTexture();
    gl.activeTexture(gl.TEXTURE6); gl.bindTexture(gl.TEXTURE_2D, ctex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([20, 24, 34, 255]));
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex);
    const cyc = document.createElement('video');
    cyc.muted = true; cyc.playsInline = true; cyc.preload = 'auto';
    G.cyc = { v: cyc, ready: false, want: 0, busy: false, dirty: false };
    G.seek = (tt) => { const C = G.cyc; C.want = tt; if (!C.ready || C.busy || Math.abs(cyc.currentTime - tt) < 0.02) return; C.busy = true; cyc.currentTime = tt; };
    cyc.addEventListener('seeked', () => { G.cyc.busy = false; G.cyc.dirty = true; G.seek(G.cyc.want); });
    cyc.addEventListener('loadeddata', () => { G.cyc.ready = true; G.cyc.dirty = true; });
    G.loadCycle = () => fetch(phone ? 'assets/day-m.mp4' : 'assets/day.mp4')
      .then((r) => (r.ok ? r.blob() : Promise.reject(r.status)))
      .then((b) => { cyc.src = URL.createObjectURL(b); cyc.load(); })
      .catch(() => {});
    G.uploadCycle = () => {
      if (!G.cyc.dirty || cyc.readyState < 2) return;
      G.cyc.dirty = false;
      gl.activeTexture(gl.TEXTURE6); gl.bindTexture(gl.TEXTURE_2D, ctex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, cyc);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex);
    };
    G.loadLights = () => G.lights.forEach(({ n, t, i }) => {"""),
        ("""    M.turnB = [n0 + 0.8, n0 + 1.0, n0 + 2.75, n0 + 2.95];
    M.cycle0 = n0 + 1.0; M.cycleStep = 0.2;   // under the headline: six times of day, back to midnight sun at n0 + 2.2
    M.scan = [n0 + 2.25, n0 + 2.7, n0 + 3.0];
    M.win = [n0 + 2.85, n0 + 3.15];
    M.groups0 = n0 + 3.2;""",
         """    M.cycle0 = n0 + 1.0; M.cycleSpan = 1.6; M.cycleStep = M.cycleSpan / 6;   // under the headline: one whole day
    const ce = M.cycle0 + M.cycleSpan;
    M.turnB = [n0 + 0.8, n0 + 1.0, ce + 0.55, ce + 0.75];
    M.scan = [ce + 0.05, ce + 0.5, ce + 0.8];
    M.win = [ce + 0.65, ce + 0.95];
    M.groups0 = ce + 1.0;"""),
        ("""    const lw = [0, 0, 0, 0];
    {
      const keys""",
         """    const lw = [0, 0, 0, 0];
    const cp = ramp(Y, M.cycle0, M.cycle0 + M.cycleSpan);
    let cw = 0;
    if (G.cyc && G.cyc.ready) {
      cw = ramp(Y, M.cycle0 - 0.04, M.cycle0 + 0.02) * (1 - ramp(Y, M.cycle0 + M.cycleSpan + 0.02, M.cycle0 + M.cycleSpan + 0.12));
      if (cw > 0) G.seek(cp * Math.max(0, (G.cyc.v.duration || 0) - 0.06));
      const label = Y < M.cycle0 ? 'Midnight sun' : DAY.find(([u]) => cp < u)[1];
      if (label !== timeEl.textContent) timeEl.textContent = label;
    } else {
      const keys"""),
        ("""      if (label !== timeEl.textContent) timeEl.textContent = label;
    }
    const d = 1.06""",
         """      if (label !== timeEl.textContent) timeEl.textContent = label;
    }
    const d = 1.06"""),
        ("""  const timeEl = $('.clock b');""",
         """  const timeEl = $('.clock b');
  // what the time-lapse shows, by how far through it you are (five clips, a fifth each)
  const DAY = [[0.03, 'Midnight sun'], [0.15, 'Morning'], [0.25, 'Noon'], [0.36, 'Afternoon'], [0.46, 'Sunset'], [0.56, 'Dusk'], [0.68, 'Night'], [0.82, 'Sunrise'], [1.01, 'Midnight sun']];"""),
        ("      gl.uniform4f(G.uW, lw[0], lw[1], lw[2], lw[3]);\n",
         "      gl.uniform4f(G.uW, lw[0], lw[1], lw[2], lw[3]);\n      if (cw > 0) G.uploadCycle();\n      gl.uniform1i(G.uCycT, 6); gl.uniform1f(G.uCyc, cw);\n"),
        ("    if (G.loadLights) setTimeout(G.loadLights, still ? 0 : 900);\n",
         "    if (G.loadLights) setTimeout(G.loadLights, still ? 0 : 900);\n    if (G.loadCycle && !still) setTimeout(G.loadCycle, 1400);\n"),
    ],
    "site.css": [
        (".night { position: relative; height: 590vh; color: var(--snow); }", ".night { position: relative; height: 630vh; color: var(--snow); }"),
        ("  .night { height: 650vh; }", "  .night { height: 690vh; }"),
    ],
    "lab/walk.mjs": [
        ("""["06-sunrise", M.cycle0 + 0.2], ["07-day", M.cycle0 + 0.4], ["08-sunset", M.cycle0 + 0.6], ["08b-night", M.cycle0 + 0.8],
  ["08c-sunrise2", M.cycle0 + 1.0], ["08d-midnight", M.cycle0 + 1.2],""",
         """["06-morning", M.cycle0 + M.cycleSpan * 0.1], ["07-noon", M.cycle0 + M.cycleSpan * 0.2], ["08-afternoon", M.cycle0 + M.cycleSpan * 0.3],
  ["08a-sunset", M.cycle0 + M.cycleSpan * 0.4], ["08b-dusk", M.cycle0 + M.cycleSpan * 0.5], ["08c-night", M.cycle0 + M.cycleSpan * 0.6],
  ["08d-dawn", M.cycle0 + M.cycleSpan * 0.7], ["08e-sunrise", M.cycle0 + M.cycleSpan * 0.8], ["08f-midnight", M.cycle0 + M.cycleSpan * 0.97],"""),
        ("""["08e-scan", M.scan[0] + 0.25]""", """["08g-scan", M.scan[0] + 0.25]"""),
    ],
}

texts = {f: (ROOT / f).read_text(encoding="utf-8") for f in EDITS}
bad = [(f, a[:70]) for f, es in EDITS.items() for a, _ in es if texts[f].count(a) != 1]
if bad:
    raise SystemExit("anchors not found exactly once: " + repr(bad))
for f, es in EDITS.items():
    s = texts[f]
    for a, b in es:
        s = s.replace(a, b, 1)
    (ROOT / f).write_text(s, encoding="utf-8")
print("applied", sum(len(es) for es in EDITS.values()), "edits")

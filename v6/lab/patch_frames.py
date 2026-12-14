"""The day time-lapse through DayFrames (frames.js): decoded frame by frame near the scroll position and
blended between neighbours every display frame. The seeked <video> stays as the fallback, ?cyc=seek forces
it for comparisons. Also: the scroll-to-time mapping evens out the footage's speed (assets/day.json), the
fjord clip uploads only when it has a new frame, and the shader skips the glass and dawn work where
nothing of them shows. Anchors counted before writing."""
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent

EDITS = {
    "index.html": [
        ('<script src="site.js"></script>', '<script src="frames.js"></script>\n<script src="site.js"></script>'),
    ],
    "site.js": [
        # shader: two neighbouring frames and how far between them
        ("uniform sampler2D uTex, uScan, uL0, uL1, uL2, uL3, uCycT; uniform float uScanX, uScanA, uCyc; uniform vec4 uW;\n",
         "uniform sampler2D uTex, uScan, uL0, uL1, uL2, uL3, uCyA, uCyB; uniform float uScanX, uScanA, uCyc, uCyK; uniform vec4 uW;\n"),
        ("    c = mix(c, texture2D(uCycT, sr).rgb, uCyc);\n",
         "    vec3 cy = texture2D(uCyA, sr).rgb;\n    if (uCyK > 0.001) cy = mix(cy, texture2D(uCyB, sr).rgb, uCyK);\n    c = mix(c, cy, uCyc);\n"),
        # shader: compute the glass only where it shows, the night only where the glass has opened
        ("""  // the glass: day light, warming into a refracted, sunlit fjord, then dawn
  float w=smoothstep(0.02,0.34,uS);
  vec3 duskC=fjord(vec2(uv.x+o*0.11, uv.y));
  duskC=duskC*vec3(1.22,0.92,0.78)+vec3(0.10,0.035,0.0);
  vec3 glass=mix(dayField(p,A),duskC,w);
  float lit=smoothstep(0.0,0.05,f)*(1.0-smoothstep(0.05,0.2,f));
  glass+=0.045*lit*(1.0-0.5*w);
  glass*=1.0-0.045*smoothstep(0.6,1.0,f);

  // the night behind it
  vec3 nightC=fjord(uv);
  nightC*=1.0-0.55*uVeil;
  nightC*=1.0-0.22*smoothstep(0.55,1.25,length((uv-vec2(0.5,0.45))*vec2(A*0.7,1.0)));

  float px=1.0/ribPx;
  float edge=0.5*op*1.04;
  float m=smoothstep(edge+px, edge-px, abs(f-0.5));
  vec3 col=mix(glass,nightC,m);
""",
         """  float px=1.0/ribPx;
  float edge=0.5*op*1.04;
  float m=smoothstep(edge+px, edge-px, abs(f-0.5));
  float lit=smoothstep(0.0,0.05,f)*(1.0-smoothstep(0.05,0.2,f));

  // the glass: day light, warming into a refracted, sunlit fjord, then dawn (skipped once fully open)
  vec3 glass=vec3(0.0);
  if (m < 0.999) {
    float w=smoothstep(0.02,0.34,uS);
    vec3 duskC=vec3(0.0);
    if (w > 0.001) { duskC=fjord(vec2(uv.x+o*0.11, uv.y)); duskC=duskC*vec3(1.22,0.92,0.78)+vec3(0.10,0.035,0.0); }
    glass=mix(dayField(p,A),duskC,w);
    glass+=0.045*lit*(1.0-0.5*w);
    glass*=1.0-0.045*smoothstep(0.6,1.0,f);
  }

  // the night behind it (only where the glass has opened)
  vec3 nightC=vec3(0.0);
  if (m > 0.001) {
    nightC=fjord(uv);
    nightC*=1.0-0.55*uVeil;
    nightC*=1.0-0.22*smoothstep(0.55,1.25,length((uv-vec2(0.5,0.45))*vec2(A*0.7,1.0)));
  }
  vec3 col=mix(glass,nightC,m);
"""),
        ("""  vec3 dawnG=dawnField(p,A)+0.045*lit;
  dawnG*=1.0-0.045*smoothstep(0.6,1.0,f);
  col=mix(col,dawnG,close);
""",
         """  if (close > 0.001) {
    vec3 dawnG=dawnField(p,A)+0.045*lit;
    dawnG*=1.0-0.045*smoothstep(0.6,1.0,f);
    col=mix(col,dawnG,close);
  }
"""),
        ("'uL0', 'uL1', 'uL2', 'uL3', 'uW', 'uCycT', 'uCyc'].forEach", "'uL0', 'uL1', 'uL2', 'uL3', 'uW', 'uCyA', 'uCyB', 'uCyc', 'uCyK'].forEach"),
        # the frame decoder, with the seeked video as the fallback
        ("""    G.loadLights = () => G.lights.forEach(({ n, t, i }) => {""",
         """    // the day, preferred way: decoded frame by frame near the scroll position (frames.js), the video above as fallback
    G.ctex = ctex;
    G.restore = () => { gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex); };
    G.loadDay = () => {
      fetch('assets/day.json').then((r) => r.json()).then((j) => { G.warp = j.warp; }).catch(() => {});
      const forceSeek = /[?&]cyc=seek/.test(location.search);
      if (!forceSeek && window.DayFrames) {
        G.day = window.DayFrames(gl, phone ? 'assets/day-m.mp4' : 'assets/day.mp4', { unit: 7, slots: phone ? 12 : 16, restore: G.restore });
        if (!G.day.failed) {
          G.day.load().then(() => { if (G.day.failed) G.loadCycle(); });
          return;
        }
      }
      G.loadCycle();
    };
    G.loadLights = () => G.lights.forEach(({ n, t, i }) => {"""),
        # the fjord clip: upload only when it has a new frame
        ("""      vid.addEventListener('playing', () => { G.video = vid; G.img = [vid.videoWidth, vid.videoHeight]; }, { once: true });
    }
    G.upload = () => { if (G.video && G.video.readyState >= 2) { gl.bindTexture(gl.TEXTURE_2D, tex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, G.video); } };""",
         """      vid.addEventListener('playing', () => { G.video = vid; G.img = [vid.videoWidth, vid.videoHeight]; }, { once: true });
      if (vid.requestVideoFrameCallback) { const nf = () => { G.vNew = true; G.vCb = performance.now(); vid.requestVideoFrameCallback(nf); }; vid.requestVideoFrameCallback(nf); }
    }
    const rvfc = !!vid.requestVideoFrameCallback;
    G.upload = () => {
      // skip when the clip has shown no new frame since the last upload (if its frame callbacks are arriving at all)
      if (!G.video || G.video.readyState < 2 || (rvfc && performance.now() - (G.vCb || 0) < 300 && !G.vNew && G.vDone)) return;
      G.vNew = false; G.vDone = true;
      gl.bindTexture(gl.TEXTURE_2D, tex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, G.video);
    };"""),
        # per frame: evened-out position, the frame path first
        ("""    const cp = ramp(Y, M.cycle0, M.cycle0 + M.cycleSpan);
    let cw = 0;
    if (G.cyc && G.cyc.ready) {
      cw = ramp(Y, M.cycle0 - 0.04, M.cycle0 + 0.02) * (1 - ramp(Y, M.cycle0 + M.cycleSpan + 0.02, M.cycle0 + M.cycleSpan + 0.12));
      if (cw > 0) G.seek(cp * Math.max(0, (G.cyc.v.duration || 0) - 0.06));
      const label = Y < M.cycle0 ? 'Midnight sun' : DAY.find(([u]) => cp < u)[1];
      if (label !== timeEl.textContent) timeEl.textContent = label;
    } else {""",
         """    const cp = ramp(Y, M.cycle0, M.cycle0 + M.cycleSpan);
    // scroll progress -> position in the footage, evened out so the day moves at one steady pace
    const vu = warpAt(cp);
    let cw = 0, cyPair = null;
    const cwin = ramp(Y, M.cycle0 - 0.04, M.cycle0 + 0.02) * (1 - ramp(Y, M.cycle0 + M.cycleSpan + 0.02, M.cycle0 + M.cycleSpan + 0.12));
    const dayOk = G.day && !G.day.failed;
    if (dayOk && Y > M.cycle0 - 0.6 && Y < M.cycle0 + M.cycleSpan + 0.2) G.day.want(vu * (G.day.n - 1));
    if (dayOk && G.day.ready && cwin > 0) cyPair = G.day.pair();
    if (cyPair || (!dayOk && G.cyc && G.cyc.ready)) {
      cw = cwin;
      if (!cyPair && cw > 0) G.seek(vu * Math.max(0, (G.cyc.v.duration || 0) - 0.06));
      const label = Y < M.cycle0 ? 'Midnight sun' : DAY.find(([u]) => vu < u)[1];
      if (label !== timeEl.textContent) timeEl.textContent = label;
    } else {"""),
        ("""      if (cw > 0) G.uploadCycle();
      gl.uniform1i(G.uCycT, 6); gl.uniform1f(G.uCyc, cw);
""",
         """      if (cyPair) {
        gl.activeTexture(gl.TEXTURE6); gl.bindTexture(gl.TEXTURE_2D, cyPair[0]);
        gl.activeTexture(gl.TEXTURE7); gl.bindTexture(gl.TEXTURE_2D, cyPair[1]);
        G.restore();
        gl.uniform1f(G.uCyK, cyPair[2]);
      } else {
        if (cw > 0) G.uploadCycle();
        gl.activeTexture(gl.TEXTURE6); gl.bindTexture(gl.TEXTURE_2D, G.ctex);
        G.restore();
        gl.uniform1f(G.uCyK, 0);
      }
      gl.uniform1i(G.uCyA, 6); gl.uniform1i(G.uCyB, 7); gl.uniform1f(G.uCyc, cw);
"""),
        ("""      if (s > 0.02 && d < 1.1) G.upload();\n""", """      if (s > 0.02 && d < 1.1 && cw < 0.999) G.upload();\n"""),
        ("""  const railTop = [0, 0.25, 0.5, 0.75, 1];\n""",
         """  const railTop = [0, 0.25, 0.5, 0.75, 1];
  // scroll progress (0..1) -> position in the day footage (0..1), from assets/day.json; gentle start and stop
  const warpAt = (u) => {
    u = u - 0.3 * Math.sin(u * Math.PI * 2) / (Math.PI * 2);   // a little slower at both ends (0.7x), faster mid-way
    u = clamp(u);
    const w = G.warp;
    if (!w) return u;
    const x = u * (w.length - 1), i = Math.min(Math.floor(x), w.length - 2);
    return w[i] + (w[i + 1] - w[i]) * (x - i);
  };
"""),
        ("""    if (G.loadCycle && !still) setTimeout(G.loadCycle, 1400);\n""", """    if (G.loadDay && !still) setTimeout(G.loadDay, 1400);\n"""),
        ("""cycN: () => (G.cyc ? G.cyc.n : 0),""",
         """cycN: () => (G.cyc ? G.cyc.n : 0),
    cycMode: () => (G.day && !G.day.failed ? (G.day.ready ? 'frames' : 'frames-loading') : G.cyc && G.cyc.ready ? 'seek' : 'stills'),
    cycWhy: () => (G.day && G.day.why) || '',
    // [wanted position, shown position] in frames, for the smoothness check
    cycProbe: () => (G.day && !G.day.failed ? [G.day.f, G.day.shown] : G.cyc ? [G.cyc.want * 24, G.cyc.shownT * 24] : [0, 0]),"""),
        # the seek fallback reports what it shows too
        ("""      G.cyc.dirty = false;
      gl.activeTexture(gl.TEXTURE6); gl.bindTexture(gl.TEXTURE_2D, ctex);""",
         """      G.cyc.dirty = false; G.cyc.shownT = cyc.currentTime;
      gl.activeTexture(gl.TEXTURE6); gl.bindTexture(gl.TEXTURE_2D, ctex);"""),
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

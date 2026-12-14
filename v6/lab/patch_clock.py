"""Around the clock: while the 24 systems step by, the fjord passes through a whole day
(sunrise, day, sunset, night, sunrise, back to midnight sun). Anchors counted before writing."""
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent

EDITS = {
    "site.js": [
        # shader: four relit plates of the same frame, blended in by weight; stills get gentle water motion
        ("uniform sampler2D uTex, uScan; uniform float uScanX, uScanA;\n",
         "uniform sampler2D uTex, uScan, uL0, uL1, uL2, uL3; uniform float uScanX, uScanA; uniform vec4 uW;\n"),
        ("""vec3 fjord(vec2 uv){
  vec3 c = texture2D(uTex, clamp(cover(uv + uM*vec2(0.006,0.004)), 0.001, 0.999)).rgb;
  return c;
}""",
         """vec3 fjord(vec2 uv){
  vec2 st = clamp(cover(uv + uM*vec2(0.006,0.004)), 0.001, 0.999);
  vec3 c = texture2D(uTex, st).rgb;
  float sw = uW.x+uW.y+uW.z+uW.w;
  if (sw > 0.001) {
    // the relit stills: the open water below the horizon moves a little, rock and sky stay still
    float water = (1.0-smoothstep(0.285, 0.296, st.y))*(1.0-texture2D(uScan, st).g);
    vec2 sr = st + water*vec2(0.0011*sin(st.y*820.0+uT*1.5)+0.0006*sin(st.x*260.0-uT*0.9), 0.0004*sin(st.x*400.0+uT*1.2));
    vec3 l = vec3(0.0);
    if (uW.x > 0.001) l += uW.x*texture2D(uL0, sr).rgb;
    if (uW.y > 0.001) l += uW.y*texture2D(uL1, sr).rgb;
    if (uW.z > 0.001) l += uW.z*texture2D(uL2, sr).rgb;
    if (uW.w > 0.001) l += uW.w*texture2D(uL3, sr).rgb;
    c = c*(1.0-sw) + l;
  }
  return c;
}"""),
        ("'uTex', 'uScan', 'uScanX', 'uScanA'].forEach",
         "'uTex', 'uScan', 'uScanX', 'uScanA', 'uL0', 'uL1', 'uL2', 'uL3', 'uW'].forEach"),
        ("    si.src = 'assets/scan.png';\n",
         """    si.src = 'assets/scan.png';
    // the other times of day, the same frame relit; loaded once the page is up
    G.lights = ['sunrise', 'day', 'sunset', 'night'].map((n, i) => {
      const t = gl.createTexture();
      gl.activeTexture(gl.TEXTURE2 + i); gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([20, 24, 34, 255]));
      return { n, t, i };
    });
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex);
    G.loadLights = () => G.lights.forEach(({ n, t, i }) => {
      const im = new Image();
      im.onload = () => { gl.activeTexture(gl.TEXTURE2 + i); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, im); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex); };
      im.src = `assets/light-${n}${phone ? '-m' : ''}.webp`;
    });
"""),
        # the scan's faint residue is gone before the day starts turning
        ("* (1 - ramp(Y, M.n0 + M.span - 0.4, M.n0 + M.span));\n",
         "* (1 - ramp(Y, M.groups0 - 0.3, M.groups0 + 0.1));\n"),
        # weights per frame
        ("      gl.uniform1f(G.uScanX, scanX); gl.uniform1f(G.uScanA, scanA); gl.uniform1i(G.uScan, 1);\n",
         """      gl.uniform1f(G.uScanX, scanX); gl.uniform1f(G.uScanA, scanA); gl.uniform1i(G.uScan, 1);
      gl.uniform1i(G.uL0, 2); gl.uniform1i(G.uL1, 3); gl.uniform1i(G.uL2, 4); gl.uniform1i(G.uL3, 5);
      gl.uniform4f(G.uW, lw[0], lw[1], lw[2], lw[3]);
"""),
        ("    const d = 1.06 - (about.getBoundingClientRect().top / VH) * 1.16;",
         """    // around the clock: one time of day per group, held at the group's centre, crossfaded between
    const lw = [0, 0, 0, 0];
    {
      const keys = [[M.groups0 - 0.12, -1]].concat(PHASES.map((ph, i) => [M.groups0 + M.groupStep * (i + 0.5), ph]));
      let a = keys[0], b = keys[0];
      for (let i = 0; i < keys.length - 1; i++) if (Y >= keys[i][0]) { a = keys[i]; b = keys[i + 1]; }
      if (Y >= keys[keys.length - 1][0]) a = b = keys[keys.length - 1];
      const k = a === b ? 0 : ease(clamp((ramp(Y, a[0], b[0]) - 0.2) / 0.6));
      if (a[1] >= 0) lw[a[1]] += 1 - k;
      if (b[1] >= 0) lw[b[1]] += k;
      const shown = k < 0.5 ? a[1] : b[1];
      const label = Y < M.groups0 - 0.12 ? 'Midnight sun' : PHASE_NAMES[shown + 1];
      if (label !== timeEl.textContent) timeEl.textContent = label;
    }
    const d = 1.06 - (about.getBoundingClientRect().top / VH) * 1.16;"""),
        ("  const offers = $$('.offer'), pic = $('.about__pic'), helpHead = $('.help__head'), mapEl = $('.contact__map');\n",
         """  const offers = $$('.offer'), pic = $('.about__pic'), helpHead = $('.help__head'), mapEl = $('.contact__map');
  // one time of day per group: sunrise, day, sunset, night, sunrise, back to midnight sun (-1)
  const PHASES = [0, 1, 2, 3, 0, -1];
  const PHASE_NAMES = ['Midnight sun', 'Sunrise', 'Day', 'Sunset', 'Night'];
  const timeEl = $('.win__time');
"""),
        ("    document.documentElement.classList.add('is-ready');\n",
         "    document.documentElement.classList.add('is-ready');\n    if (G.loadLights) setTimeout(G.loadLights, still ? 0 : 900);\n"),
    ],
    "index.html": [
        ('<b>24 systems · built and run by Guðjón</b><span class="win__state">',
         '<b>24 systems · built and run by Guðjón</b><span class="win__time" aria-hidden="true">Midnight sun</span><span class="win__state">'),
    ],
    "site.css": [
        (".win__state { margin-left: auto;",
         ".win__time { margin-left: auto; margin-right: 18px; padding: 5px 10px; border-radius: 99px; border: 1px solid var(--line-d); font: 500 11px/1 var(--mono); letter-spacing: 0.1em; text-transform: uppercase; color: var(--gold); }\n.win__state {"),
        (".rail.is-dark { color: var(--snow); }", ".rail.is-dark { color: var(--snow); text-shadow: 0 1px 10px rgba(5, 7, 11, 0.45); }"),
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

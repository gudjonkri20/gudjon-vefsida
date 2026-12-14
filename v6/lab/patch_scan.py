"""Add the land scan, the contour etchings and the retimed midnight act. Every anchor must occur once,
and all anchors are counted before anything is written."""
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent

SCAN_GLSL = r"""
  // the land gets read: one line of light crosses the fjord and leaves a trace of the rock
  if (uScanA > 0.001) {
    vec2 off = uM*vec2(0.006,0.004);
    float cell = 4.0*uDpr;
    vec2 cc = (floor(gl_FragCoord.xy/cell)+0.5)*cell;
    vec4 sd = texture2D(uScan, clamp(cover(cc/uRes + off), 0.001, 0.999));
    vec4 sl = texture2D(uScan, clamp(cover(uv + off), 0.001, 0.999));
    float behind = uScanX - uv.x;
    float passed = smoothstep(-0.002, 0.004, behind);
    float fresh = exp(-max(behind, 0.0)*6.0);
    float dotm = 1.0 - smoothstep(0.55*uDpr, 1.25*uDpr, length(gl_FragCoord.xy - cc));
    float sparse = step(0.62, fract(sin(dot(floor(gl_FragCoord.xy/cell), vec2(41.3, 17.9)))*9731.7));
    float pts = dotm*max(sd.r, sd.g*0.34*sparse);
    vec3 warm = mix(vec3(1.0,0.74,0.46), vec3(0.86,0.90,1.0), smoothstep(0.25, 0.65, uv.y));
    float vis = m*uScanA;
    col += warm*pts*passed*(0.28 + 0.9*fresh)*vis;
    col += warm*sl.r*passed*fresh*0.5*vis;
    col += vec3(1.0,0.8,0.6)*sl.g*passed*fresh*0.06*vis;
    float lx = (uv.x - uScanX)*uRes.x/uDpr;
    float line = exp(-lx*lx/3.0) + 0.22*exp(-abs(lx)/26.0);
    col += vec3(1.0,0.88,0.72)*line*(0.18 + 0.82*sl.g)*vis*step(-0.02, uScanX)*step(uScanX, 1.02);
  }
"""

EDITS = {
    "site.js": [
        ("    cards.className = 'cards' + (g.items.length > 6 ? ' c4' : g.items.length === 2 ? ' c2' : '');",
         "    cards.className = 'cards' + (g.items.length > 6 ? ' c4' : g.items.length === 2 ? ' c2 big' : g.items.length <= 3 ? ' big' : '');"),
        ("""    M.sunsetA = 0.12; M.sunsetB = n0 + 1.0;
    M.turnA = [n0 - 0.25, n0 + 0.0, n0 + 0.4, n0 + 0.62];
    M.turnB = [n0 + 0.78, n0 + 1.02, n0 + 1.4, n0 + 1.62];
    M.win = [n0 + 1.38, n0 + 1.78];
    M.groups0 = n0 + 1.8;
    M.groupStep = (n0 + M.span - 0.12 - M.groups0) / GROUPS.length;""",
         """    M.duskA = 0.1; M.duskB = n0;              // the glass warms while the first screen leaves
    M.openA = n0 + 0.05; M.openB = n0 + 0.95; // then opens, once the frame has stopped moving
    M.turnA = [n0 - 0.25, n0 + 0.0, n0 + 0.45, n0 + 0.65];
    M.turnB = [n0 + 0.8, n0 + 1.0, n0 + 1.5, n0 + 1.7];
    M.scan = [n0 + 0.95, n0 + 1.45, n0 + 1.75];
    M.win = [n0 + 1.62, n0 + 1.95];
    M.groups0 = n0 + 2.0;
    M.groupStep = (n0 + M.span - 0.1 - M.groups0) / GROUPS.length;"""),
        ("uniform sampler2D uTex;\n", "uniform sampler2D uTex, uScan; uniform float uScanX, uScanA;\n"),
        ("  col+=vec3(1.0,0.66,0.34)*rim*(0.35+0.55*nearSun);\n", "  col+=vec3(1.0,0.66,0.34)*rim*(0.35+0.55*nearSun);\n" + SCAN_GLSL),
        ("    ['uRes', 'uImg', 'uM', 'uT', 'uDpr', 'uS', 'uD', 'uVeil', 'uZoom', 'uFocusX', 'uTex'].forEach",
         "    ['uRes', 'uImg', 'uM', 'uT', 'uDpr', 'uS', 'uD', 'uVeil', 'uZoom', 'uFocusX', 'uTex', 'uScan', 'uScanX', 'uScanA'].forEach"),
        ("    G.img = [16, 9];\n",
         """    G.img = [16, 9];
    // the scan map: R = edges of the rock, G = the land mass, traced from a frame of the clip
    const stex = gl.createTexture();
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, stex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([0, 0, 0, 255]));
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex);
    const si = new Image();
    si.onload = () => { gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, stex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, si); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex); };
    si.src = 'assets/scan.png';
"""),
        ("    const s = ease(ramp(Y, M.sunsetA, M.sunsetB));\n",
         """    const s = ease(ramp(Y, M.duskA, M.duskB)) * 0.34 + ramp(Y, M.openA, M.openB) * 0.66;
    const scanX = -0.06 + 1.12 * ramp(Y, M.scan[0], M.scan[1]);
    const scanA = ramp(Y, M.scan[0] - 0.03, M.scan[0]) * (1 - 0.8 * ramp(Y, M.scan[1], M.scan[2])) * (1 - ramp(Y, M.n0 + M.span - 0.4, M.n0 + M.span));
"""),
        ("    const d = ease(ramp(Y, M.about - 1.0, M.about - 0.2));\n",
         """    const d = ease(ramp(Y, M.about - 0.55, M.about - 0.05));
    helpHead.style.opacity = 1 - ramp(Y, M.about - 0.62, M.about - 0.38);
    mapEl.style.setProperty('--r', (ramp(Y, M.contact - 0.85, M.contact - 0.02) * 118).toFixed(2));
"""),
        ("    const dark = Y > M.n0 - 0.35 && Y < M.about - 0.45;\n", "    const dark = Y > M.n0 - 0.35 && Y < M.about - 0.3;\n"),
        ("gl.uniform1i(G.uTex, 0);\n", "gl.uniform1i(G.uTex, 0);\n      gl.uniform1f(G.uScanX, scanX); gl.uniform1f(G.uScanA, scanA); gl.uniform1i(G.uScan, 1);\n"),
        ("  const offers = $$('.offer'), pic = $('.about__pic');\n",
         "  const offers = $$('.offer'), pic = $('.about__pic'), helpHead = $('.help__head'), mapEl = $('.contact__map');\n"),
    ],
    "site.css": [
        (".night { position: relative; height: 470vh; color: var(--snow); }", ".night { position: relative; height: 490vh; color: var(--snow); }"),
        ("  .night { height: 520vh; }", "  .night { height: 540vh; }"),
        (".main.swap .main__t, .main.swap .main__b {",
         """.cards.big .card { min-height: 190px; padding: 22px 22px 20px; gap: 12px; }
.cards.big .card h4 { font-size: 18px; }
.cards.big .card p { font-size: 15px; line-height: 1.55; }
.cards.big .card small { margin-top: auto; }
/* real Icelandic terrain, etched into the glass (ÍslandsDEM contours) */
.etch { position: absolute; inset: 0; z-index: 0; pointer-events: none; background: currentColor; opacity: 0.075; -webkit-mask: var(--etch) var(--ex, 50%) var(--ey, 50%) / cover no-repeat; mask: var(--etch) var(--ex, 50%) var(--ey, 50%) / cover no-repeat; }
.etch__at { position: absolute; z-index: 1; right: 18px; bottom: 14px; font: 500 10.5px/1 var(--mono); letter-spacing: 0.08em; opacity: 0.42; pointer-events: none; }
.win__bar, .win__body { position: relative; z-index: 1; }
.offer .etch { opacity: 0.08; }
.offer:nth-child(1) .etch { --ey: 22%; } .offer:nth-child(2) .etch { --ey: 78%; }
.main.swap .main__t, .main.swap .main__b {"""),
        (".contact { position: relative; min-height: 100svh;", ".contact { position: relative; overflow: hidden; min-height: 100svh;"),
        (".foot { margin-top: auto;",
         """.contact > * { position: relative; z-index: 1; }
.contact .contact__map { position: absolute; z-index: 0; right: -4vw; top: 9vh; width: min(64vw, 980px); aspect-ratio: 1200 / 1022; color: var(--ink); }
.contact__map .etch { opacity: 0.16; -webkit-mask: var(--etch) center / contain no-repeat, radial-gradient(circle at 55.6% 51.8%, #000 calc(var(--r, 0) * 1%), transparent calc(var(--r, 0) * 1% + 14%)); -webkit-mask-composite: source-in; mask: var(--etch) center / contain no-repeat, radial-gradient(circle at 55.6% 51.8%, #000 calc(var(--r, 0) * 1%), transparent calc(var(--r, 0) * 1% + 14%)); mask-composite: intersect; }
.contact__map .etch__at { right: auto; left: 55.6%; top: 51.8%; bottom: auto; margin: 14px 0 0 10px; opacity: 0.55; }
.contact__map::after { content: ""; position: absolute; left: 55.6%; top: 51.8%; width: 7px; height: 7px; margin: -3.5px 0 0 -3.5px; border-radius: 50%; background: var(--sun); box-shadow: 0 0 0 5px rgba(226, 102, 27, 0.15); opacity: calc(var(--r, 0) / 40); }
.foot { margin-top: auto;"""),
        ("  .contact { padding: 16vh 20px 28px; }",
         "  .contact { padding: 16vh 20px 28px; }\n  .contact .contact__map { width: 120vw; right: -40vw; top: 4vh; }\n  .contact__map .etch__at { display: none; }"),
    ],
    "index.html": [
        ('      <div class="win" id="win">\n', '      <div class="win" id="win">\n        <i class="etch" style="--etch:url(assets/contour-esja.webp)" aria-hidden="true"></i>\n'),
        ('          <div class="main" aria-live="polite"><h3 class="main__t"></h3><p class="main__b"></p><div class="cards"></div></div>\n        </div>\n',
         '          <div class="main" aria-live="polite"><h3 class="main__t"></h3><p class="main__b"></p><div class="cards"></div></div>\n        </div>\n        <span class="etch__at" aria-hidden="true">Esja · 64.23° N 21.70° W</span>\n'),
        ('      <article class="offer" data-wipe>\n        <p class="offer__k">Advisory</p>',
         '      <article class="offer" data-wipe>\n        <i class="etch" style="--etch:url(assets/contour-thingvellir.webp)" aria-hidden="true"></i>\n        <p class="offer__k">Advisory</p>'),
        ('      <article class="offer" data-wipe>\n        <p class="offer__k">Training and workshops</p>',
         '      <article class="offer" data-wipe>\n        <i class="etch" style="--etch:url(assets/contour-thingvellir.webp)" aria-hidden="true"></i>\n        <span class="etch__at" aria-hidden="true">Þingvellir · 64.18° N 21.13° W</span>\n        <p class="offer__k">Training and workshops</p>'),
        ('    <h2 id="contact-title" data-rise>What should AI do at your company?</h2>',
         '    <div class="contact__map" aria-hidden="true"><i class="etch" style="--etch:url(assets/contour-hnukur.webp)"></i><span class="etch__at">Hvannadalshnúkur, Iceland’s highest point · 64.01° N 16.68° W</span></div>\n    <h2 id="contact-title" data-rise>What should AI do at your company?</h2>'),
        ('      <p>The photos of me are generated with AI from my own photos, and so is the fjord.</p>',
         '      <p>The photos of me are generated with AI from my own photos, and so is the fjord. Contour lines: ÍslandsDEM v1.0, Náttúrufræðistofnun Íslands, CC BY 4.0, via Mapterhorn.</p>'),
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

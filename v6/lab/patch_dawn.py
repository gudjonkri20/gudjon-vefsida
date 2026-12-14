"""Dawn becomes a front that rises with the About section: ribs close below it in morning light,
the night stays open above it. Plus small fixes. Anchors counted before anything is written."""
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent

EDITS = {
    "site.js": [
        ("""  float dClose=clamp(uD/0.8,0.0,1.0)*0.98;
  float close=smoothstep(0.48-dl, 0.98-dl, dClose);
  float op=open*(1.0-close);""",
         """  // dawn rises as a front from below (uD = its height on screen), ribs closing a little unevenly
  float front=uD+(fract(sin(idx*12.9898)*43758.5453)-0.5)*0.05;
  float close=smoothstep(uv.y-0.015, uv.y+0.045, front);
  float op=open*(1.0-close);"""),
        ("  float w=smoothstep(0.02,0.34,uS), wd=smoothstep(0.0,0.4,uD);", "  float w=smoothstep(0.02,0.34,uS), wd=close;"),
        ("""  float n=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453);
  col+=(n-0.5)*0.008;""",
         """  // first light along the dawn front
  float fy=(uv.y-front)*uRes.y/uDpr;
  col+=vec3(1.0,0.74,0.46)*(0.22*exp(-fy*fy/6.0)+0.10*exp(-abs(fy)/22.0))*step(-0.05,uD)*step(uD,1.08);
  float n=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453);
  col+=(n-0.5)*0.008;"""),
        ("""    const d = ease(ramp(Y, M.about - 0.55, M.about - 0.05));
    helpHead.style.opacity = 1 - ramp(Y, M.about - 0.62, M.about - 0.38);
""",
         """    const d = 1 - (about.getBoundingClientRect().top / VH + 0.1);   // the dawn front, 0 = bottom edge, 1 = top
"""),
        ("    const dark = Y > M.n0 - 0.35 && Y < M.about - 0.3;\n    nav.classList.toggle('is-dark', dark);\n    rail.classList.toggle('is-dark', dark);",
         "    nav.classList.toggle('is-dark', Y > M.n0 - 0.35 && d < 0.94);\n    rail.classList.toggle('is-dark', Y > M.n0 - 0.2 && d < 0.5);"),
        ("      if (s > 0.02 && d < 1) G.upload();", "      if (s > 0.02 && d < 1.1) G.upload();"),
        ("    col += warm*pts*passed*(0.28 + 0.9*fresh)*vis;", "    col += warm*pts*passed*(0.34 + 1.0*fresh)*vis;"),
    ],
    "site.css": [
        (".turn--a { top: 44%; margin: 0;", ".turn--a::before { content: \"\"; position: absolute; z-index: -1; left: 50%; top: 50%; width: min(1100px, 96%); height: 260%; translate: -50% -50%; background: radial-gradient(closest-side, rgba(24, 12, 6, 0.42), rgba(24, 12, 6, 0)); }\n.turn--a { top: 44%; margin: 0; text-shadow: 0 2px 24px rgba(24, 12, 6, 0.35);"),
        (".contact__map .etch { opacity: 0.16;", ".contact__map .etch { opacity: 0.22;"),
        (".contact__map .etch__at { right: auto; left: 55.6%; top: 51.8%; bottom: auto; margin: 14px 0 0 10px; opacity: 0.55; }",
         ".contact__map .etch__at { right: 44.4%; left: auto; top: 51.8%; bottom: auto; margin: 12px 12px 0 0; text-align: right; line-height: 1.5; opacity: 0.6; white-space: nowrap; }"),
    ],
    "index.html": [
        ('<span class="etch__at">Hvannadalshnúkur, Iceland’s highest point · 64.01° N 16.68° W</span>',
         '<span class="etch__at">Hvannadalshnúkur, Iceland’s highest point<br>64.01° N 16.68° W</span>'),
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

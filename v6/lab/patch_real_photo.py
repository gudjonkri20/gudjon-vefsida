"""His call 12-11: no portrait on the first screen; the one photo of him is the real one (beside the Van Gogh),
in About. His girlfriend found the AI portraits "very AI-y". Anchors counted before writing."""
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent

EDITS = {
    "index.html": [
        ("""      <figure class="him" data-depth>
        <div class="arch" data-d="0.35" aria-hidden="true"></div>
        <img class="him__img" data-d="0.7" src="assets/him-studio.webp" alt="Guðjón Kristjánsson" width="1440" height="1800">
        <div class="chip chip--a" data-d="1.3"><span class="dot"></span><span>Open to advisory and training<small>On-site in Iceland or remote</small></span></div>
        <div class="chip chip--b" data-d="1.6"><span class="ico" aria-hidden="true"></span><span>AI Specialist at Icelandia<small>Reykjavík · 64.1° N</small></span></div>
      </figure>
""", ""),
        ("""        <div class="ctas"><a class="btn btn--lg" href="#contact">Work with me</a><a class="more" href="#work">See what I’ve built</a></div>
""",
         """        <div class="ctas"><a class="btn btn--lg" href="#contact">Work with me</a><a class="more" href="#work">See what I’ve built</a></div>
        <p class="status"><span class="dot" aria-hidden="true"></span>Open to advisory and training<small>On-site in Iceland or remote</small></p>
"""),
        ("""<img src="assets/him-front.webp" alt="Guðjón Kristjánsson" width="1200" height="1500" decoding="async">""",
         """<img src="assets/him-gallery.webp" alt="Guðjón Kristjánsson beside Van Gogh’s Wheat Field with Cypresses" width="768" height="1024" decoding="async">"""),
        ("""<p>The photos of me are generated with AI from my own photos, and so is the fjord.""",
         """<p>The photo of me is real. The fjord and its day are generated with AI."""),
    ],
    "site.css": [
        (""".hero__grid { width: 100%; max-width: 1440px; margin: 0 auto; display: grid; grid-template-columns: minmax(0, 1fr) 540px; column-gap: 40px; padding: 0 calc(var(--gut) + 40px) 0 var(--gut); min-height: 0; }
.hero__copy { align-self: center; padding-top: 60px; will-change: transform, opacity; }""",
         """.hero__grid { width: 100%; max-width: 1440px; margin: 0 auto; display: grid; grid-template-columns: minmax(0, 1fr); padding: 0 calc(var(--gut) + 40px) 0 var(--gut); min-height: 0; }
.hero__copy { align-self: center; max-width: 900px; padding-top: 60px; will-change: transform, opacity; }"""),
        ("""h1 { margin: 0; font-size: clamp(54px, 6.6vw, 100px);""", """h1 { margin: 0; font-size: clamp(54px, 8vw, 124px);"""),
        (""".js .stats { animation-delay: 0.15s; } .js .lede { animation-delay: 0.55s; } .js .ctas { animation-delay: 0.7s; }
""",
         """.js .stats { animation-delay: 0.15s; } .js .lede { animation-delay: 0.55s; } .js .ctas { animation-delay: 0.7s; }
.status { display: flex; align-items: center; gap: 10px; margin: 40px 0 0; font-size: 14px; font-weight: 500; color: var(--ink-2); }
.status small { font: 400 12px/1 var(--mono); color: var(--ink-3); letter-spacing: 0.02em; margin-left: 4px; }
.status .dot { width: 8px; height: 8px; border-radius: 50%; background: #22A35A; animation: pulse 2.4s ease-out infinite; }
.js .status { animation: fade 1.2s var(--ease) 0.9s both; }
"""),
        (""".him { position: relative; margin: 0; align-self: end; height: calc(100% - 100px); will-change: transform; }
.js .him { animation: up 1.5s var(--ease) 0.3s both; }
.him > * { will-change: transform; }
""", ""),
        (""".arch { position: absolute; left: 50%; bottom: 0; margin-left: -215px; width: 430px; height: 76%; border-radius: 215px 215px 0 0; background: linear-gradient(180deg, rgba(255, 255, 255, 0.62), rgba(255, 255, 255, 0.2)); border: 1px solid var(--edge); border-bottom: 0; backdrop-filter: blur(6px); -webkit-backdrop-filter: blur(6px); box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.9); }
.him__img { position: absolute; left: 50%; bottom: 0; height: 96%; width: auto; max-width: none; translate: -50% 0; filter: drop-shadow(0 30px 40px rgba(60, 30, 10, 0.18)); }
.chip { position: absolute; display: flex; align-items: center; gap: 10px; padding: 11px 16px; border-radius: 14px; background: rgba(255, 255, 255, 0.74); backdrop-filter: blur(14px) saturate(1.4); -webkit-backdrop-filter: blur(14px) saturate(1.4); border: 1px solid var(--edge); box-shadow: 0 18px 40px -20px rgba(14, 17, 22, 0.35); font-size: 14px; font-weight: 500; white-space: nowrap; }
.js .chip { animation: pop 1.1s var(--spring) both; }
.js .chip--a { animation-delay: 1s; } .js .chip--b { animation-delay: 1.2s; }
.chip small { display: block; font: 400 12px/1.3 var(--mono); color: var(--ink-3); letter-spacing: 0.02em; }
.chip .dot { width: 8px; height: 8px; border-radius: 50%; background: #22A35A; animation: pulse 2.4s ease-out infinite; }
.chip .ico { width: 30px; height: 30px; border-radius: 50%; background: linear-gradient(180deg, var(--sun) 0 50%, var(--ink) 50% 100%); box-shadow: 0 0 0 4px rgba(226, 102, 27, 0.12); }
.chip--a { left: -34px; top: 40%; }
.chip--b { right: -14px; top: 72%; }
""", ""),
        # a real photo, not a cut-out: fill the frame, with room to drift
        (""".about__pic img { position: absolute; left: 50%; bottom: 0; height: 100%; width: auto; max-width: none; translate: -50% calc(var(--pp, 0) * 1px); }""",
         """.about__pic img { position: absolute; left: 0; top: -5%; width: 100%; height: 110%; max-width: none; object-fit: cover; object-position: 62% 40%; translate: 0 calc(var(--pp, 0) * 1px); }"""),
        ("""  .hero { height: auto; min-height: 0; }
""", """  .hero { height: auto; min-height: 100svh; }
"""),
        ("""  .him { height: 470px; margin-top: 24px; }
  .arch { width: 300px; margin-left: -150px; height: 78%; border-radius: 150px 150px 0 0; }
  .chip { font-size: 12.5px; padding: 9px 12px; } .chip small { font-size: 10.5px; }
  .chip--a { left: -6px; top: 36%; } .chip--b { right: -6px; top: 74%; }
""", """  .status { margin-top: 30px; flex-wrap: wrap; row-gap: 4px; } .status small { flex-basis: 100%; margin-left: 18px; }
"""),
    ],
    "site.js": [
        ("""  const heroCopy = $('.hero__copy'), him = $('.him');""", """  const heroCopy = $('.hero__copy');"""),
        ("""'contour-hnukur', 'him-front'].map""", """'contour-hnukur', 'him-gallery'].map"""),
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

"""Move the day cycle to the headline: "Mine works around the clock." holds while the fjord runs
sunrise, day, sunset, night, sunrise, back to midnight sun; then the scan; then the systems on midnight sun.
Anchors counted before anything is written."""
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent

EDITS = {
    "site.js": [
        ("""    M.turnB = [n0 + 0.8, n0 + 1.0, n0 + 1.5, n0 + 1.7];
    M.scan = [n0 + 0.95, n0 + 1.45, n0 + 1.75];
    M.win = [n0 + 1.62, n0 + 1.95];
    M.groups0 = n0 + 2.0;""",
         """    M.turnB = [n0 + 0.8, n0 + 1.0, n0 + 2.75, n0 + 2.95];
    M.cycle0 = n0 + 1.0; M.cycleStep = 0.2;   // under the headline: six times of day, back to midnight sun at n0 + 2.2
    M.scan = [n0 + 2.25, n0 + 2.7, n0 + 3.0];
    M.win = [n0 + 2.85, n0 + 3.15];
    M.groups0 = n0 + 3.2;"""),
        ("* (1 - ramp(Y, M.groups0 - 0.3, M.groups0 + 0.1));\n", "* (1 - ramp(Y, M.win[0], M.win[1]));\n"),
        ("""    // around the clock: one time of day per group, held at the group's centre, crossfaded between
    const lw = [0, 0, 0, 0];
    {
      const keys = [[M.groups0 - 0.12, -1]].concat(PHASES.map((ph, i) => [M.groups0 + M.groupStep * (i + 0.5), ph]));""",
         """    // around the clock: under the headline the fjord runs through a whole day, each light held, crossfaded between
    const lw = [0, 0, 0, 0];
    {
      const keys = [[M.cycle0, -1]].concat(PHASES.map((ph, i) => [M.cycle0 + M.cycleStep * (i + 1), ph]));"""),
        ("      const label = Y < M.groups0 - 0.12 ? 'Midnight sun' : PHASE_NAMES[shown + 1];",
         "      const label = Y < M.cycle0 ? 'Midnight sun' : PHASE_NAMES[shown + 1];"),
        ("  // one time of day per group: sunrise, day, sunset, night, sunrise, back to midnight sun (-1)",
         "  // the day under the headline: sunrise, day, sunset, night, sunrise, back to midnight sun (-1)"),
        ("  const timeEl = $('.win__time');", "  const timeEl = $('.clock b');"),
    ],
    "index.html": [
        ('<span class="win__time" aria-hidden="true">Midnight sun</span>', ''),
        ('        <p>24 systems built at Icelandia. All but one are running.</p>\n',
         '        <p>24 systems built at Icelandia. All but one are running.</p>\n        <span class="clock" aria-hidden="true"><i></i><b>Midnight sun</b></span>\n'),
    ],
    "site.css": [
        (".win__time { margin-left: auto; margin-right: 18px; padding: 5px 10px; border-radius: 99px; border: 1px solid var(--line-d); font: 500 11px/1 var(--mono); letter-spacing: 0.1em; text-transform: uppercase; color: var(--gold); }\n.win__state {",
         ".clock { display: inline-flex; align-items: center; gap: 9px; margin-top: 24px; padding: 8px 14px 8px 11px; border-radius: 99px; background: rgba(10, 14, 22, 0.32); border: 1px solid rgba(255, 255, 255, 0.18); backdrop-filter: blur(10px); -webkit-backdrop-filter: blur(10px); }\n.clock i { width: 8px; height: 8px; border-radius: 50%; background: var(--gold); box-shadow: 0 0 12px var(--gold); }\n.clock b { font: 500 11.5px/1 var(--mono); letter-spacing: 0.14em; text-transform: uppercase; color: var(--snow); min-width: 12ch; text-align: left; }\n.win__state { margin-left: auto;"),
        (".turn--b { top: 34%; }",
         ".turn--b { top: 32%; }\n.turn--b::before { content: \"\"; position: absolute; z-index: -1; left: 50%; top: 42%; width: min(1200px, 100%); height: 190%; translate: -50% -50%; background: radial-gradient(closest-side, rgba(10, 12, 18, 0.34), rgba(10, 12, 18, 0)); }"),
        (".night { position: relative; height: 490vh; color: var(--snow); }", ".night { position: relative; height: 590vh; color: var(--snow); }"),
        ("  .night { height: 540vh; }", "  .night { height: 650vh; }"),
    ],
    "lab/walk.mjs": [
        ("""  ["05-opened", M.n0 + 0.9], ["06-scan", M.n0 + 1.15], ["07-scan2", M.n0 + 1.38], ["08-trace", M.n0 + 1.6], ["09-rising", M.n0 + 1.85],""",
         """  ["05-opened", M.n0 + 0.9], ["06-sunrise", M.cycle0 + 0.2], ["07-day", M.cycle0 + 0.4], ["08-sunset", M.cycle0 + 0.6], ["08b-night", M.cycle0 + 0.8],
  ["08c-sunrise2", M.cycle0 + 1.0], ["08d-midnight", M.cycle0 + 1.2], ["08e-scan", M.scan[0] + 0.25], ["09-rising", M.win[0] + 0.2],"""),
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

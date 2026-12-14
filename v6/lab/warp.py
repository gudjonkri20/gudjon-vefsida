"""Even out how fast the day moves under the scroll.

    python lab/motion.py && python lab/warp.py     -> assets/day.json

The five joined clips move at very different speeds (frame-to-frame change from 0.8 to 5.8: the last
clip nearly stands still, dusk races). Mapped straight onto the scroll, one stretch feels stuck and the
next jumps. This maps scroll progress to video position so the visible change per scrolled pixel is
close to even: 75 % equal change, 25 % equal time, from the motion measured by lab/motion.py, smoothed
over one second so the speed itself changes gently.
"""
import json
from pathlib import Path

import numpy as np

ROOT = Path(__file__).resolve().parent.parent
m = json.loads((ROOT / "lab" / "clip" / "motion.json").read_text())
n = m["n"]
d = np.array(m["diff"], dtype=np.float64)                       # change from frame i to i+1, n-1 values
k = np.ones(25) / 25
speed = np.convolve(np.pad(d, 12, mode="edge"), k, mode="valid")  # one-second average, still n-1 values
eq = np.concatenate([[0.0], np.cumsum(speed)]); eq /= eq[-1]      # progress if every change counted equally
lin = np.arange(n) / (n - 1)
prog = 0.75 * eq + 0.25 * lin                                     # progress at each frame, rising
KN = 96
u = np.linspace(0, 1, KN + 1)
pos = np.interp(u, prog, np.arange(n)) / (n - 1)                  # video position (0..1) at each scroll knot
out = {"n": n, "fps": 24, "warp": [round(float(x), 5) for x in pos]}
(ROOT / "assets" / "day.json").write_text(json.dumps(out, separators=(",", ":")))
seg = [float(np.interp(i / 5, pos, u)) for i in range(6)]        # where each clip starts, in scroll progress
print("clip starts at scroll progress:", " ".join(f"{s:.3f}" for s in seg))
# check: change per scroll step, before and after
def per_step(p):
    f = p * (n - 1); c = np.concatenate([[0.0], np.cumsum(d)])
    ch = np.diff(np.interp(f, np.arange(n), c)); return ch / ch.mean()
before, after = per_step(u), per_step(pos)
print(f"change per scroll step, relative to mean: before {before.min():.2f}..{before.max():.2f}, after {after.min():.2f}..{after.max():.2f}")

"""How evenly does the day time-lapse move? Frame-to-frame change and brightness, per frame.

    python lab/motion.py [video]   -> prints a per-half-second table and writes lab/clip/motion.json

A scroll-scrubbed clip looks clunky where its motion is uneven: a stall (sun parked at a clip's end),
a burst (a jump), or brightness flicker. This measures all three so they show up as numbers.
"""
import json
import subprocess
import sys
from pathlib import Path

import numpy as np

ROOT = Path(__file__).resolve().parent.parent
FF = str(Path.home() / "AppData/Roaming/Python/Python312/site-packages/imageio_ffmpeg/binaries/ffmpeg-win-x86_64-v7.1.exe")
src = Path(sys.argv[1]) if len(sys.argv) > 1 else ROOT / "gen" / "day-master.mp4"
W, H = 320, 180

raw = subprocess.run([FF, "-v", "error", "-i", str(src), "-vf", f"scale={W}:{H}", "-f", "rawvideo", "-pix_fmt", "rgb24", "-"],
                     capture_output=True, check=True).stdout
fr = np.frombuffer(raw, np.uint8).reshape(-1, H, W, 3).astype(np.float32)
n = len(fr)
diff = np.abs(fr[1:] - fr[:-1]).mean(axis=(1, 2, 3))          # change from frame i to i+1
lum = fr.mean(axis=(1, 2, 3))
# flicker: brightness change that is not part of the slow trend
trend = np.convolve(lum, np.ones(9) / 9, mode="same")
flick = np.abs(lum - trend)

print(f"{src.name}: {n} frames")
print(" t(s)   change/frame  (min..max)   lum   flicker")
for s in range(0, n - 1, 12):
    d = diff[s:s + 12]
    print(f"{s / 24:5.1f}   {d.mean():6.2f}       ({d.min():5.2f}..{d.max():5.2f})  {lum[s]:5.1f}  {flick[s:s + 12].max():5.2f}")
print(f"overall change/frame: median {np.median(diff):.2f}, p95 {np.percentile(diff, 95):.2f}, max {diff.max():.2f} at frame {diff.argmax()}")
(ROOT / "lab" / "clip").mkdir(exist_ok=True)
(ROOT / "lab" / "clip" / "motion.json").write_text(json.dumps({"n": n, "diff": diff.round(3).tolist(), "lum": lum.round(2).tolist()}))

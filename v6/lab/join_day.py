"""Join the five time-lapse clips into one day and encode it for scroll scrubbing.

    python lab/join_day.py     -> assets/day.mp4 (desktop), assets/day-m.mp4 (phone), lab/clip/day-strip.jpg

Each clip after the first starts on the frame the previous one ended on, so its first frame is dropped.
The seams are measured (mean absolute difference, 0-255) so a jump shows up as a number, not a hunch.
"""
import subprocess
from pathlib import Path

import numpy as np

ROOT = Path(__file__).resolve().parent.parent
FF = str(Path.home() / "AppData/Roaming/Python/Python312/site-packages/imageio_ffmpeg/binaries/ffmpeg-win-x86_64-v7.1.exe")
CLIPS = [ROOT / "gen" / f"cycle-{n}.mp4" for n in ("1-morning", "2-afternoon", "3-dusk", "4-dawn", "5-midnight")]
W, H = 480, 270


def frames(path, which):
    """First or last frame, small, as an array."""
    pre = ["-sseof", "-0.08"] if which == "last" else []
    raw = subprocess.run([FF, "-v", "error", *pre, "-i", str(path), "-frames:v", "1", "-vf", f"scale={W}:{H}",
                          "-f", "rawvideo", "-pix_fmt", "rgb24", "-"], capture_output=True, check=True).stdout
    return np.frombuffer(raw[: W * H * 3], np.uint8).reshape(H, W, 3).astype(np.float32)


for a, b in zip(CLIPS, CLIPS[1:]):
    d = np.abs(frames(a, "last") - frames(b, "first")).mean()
    print(f"seam {a.stem} -> {b.stem}: mean abs diff {d:.1f}")

inputs = sum((["-i", str(c)] for c in CLIPS), [])
chain = "".join(f"[{i}:v]" + ("trim=start_frame=1,setpts=PTS-STARTPTS," if i else "") + f"fps=24,format=yuv420p[v{i}];" for i in range(5))
chain += "".join(f"[v{i}]" for i in range(5)) + "concat=n=5:v=1:a=0[day]"
master = ROOT / "gen" / "day-master.mp4"
subprocess.run([FF, "-v", "error", "-y", *inputs, "-filter_complex", chain, "-map", "[day]", "-an",
                "-c:v", "libx264", "-preset", "slow", "-crf", "16", str(master)], check=True)

# The page decodes this frame by frame (WebCodecs) to follow the scroll. Keyframes every 8 frames, so any
# frame is at most 8 decodes away; no B-frames, so decode order is display order and each frame comes out
# as soon as it is fed. The same file still works in a <video> element, the fallback.
for out, scale, gop, crf in ((ROOT / "assets" / "day.mp4", "1920:1080", 8, 25), (ROOT / "assets" / "day-m.mp4", "1280:720", 8, 27)):
    subprocess.run([FF, "-v", "error", "-y", "-i", str(master), "-vf", f"scale={scale}:flags=lanczos", "-an",
                    "-c:v", "libx264", "-profile:v", "high", "-preset", "slow", "-crf", str(crf), "-bf", "0",
                    "-g", str(gop), "-keyint_min", str(gop), "-sc_threshold", "0", "-pix_fmt", "yuv420p",
                    "-movflags", "+faststart", str(out)], check=True)
    print(f"{out.name}: {out.stat().st_size / 1e6:.1f} MB")

subprocess.run([FF, "-v", "error", "-y", "-i", str(master), "-vf", "fps=0.8,scale=384:-1,tile=10x2", "-frames:v", "1",
                str(ROOT / "lab" / "clip" / "day-strip.jpg")], check=True)
print("strip ok")

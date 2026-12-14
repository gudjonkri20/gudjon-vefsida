"""The land as a scanner would trace it, from a frame of the fjord clip itself (so it lines up).

    python lab/edges.py   -> assets/scan.png   R = edges of the land, G = the land mass (mountain + shore)

Sky and open water are left out: the trace belongs to rock, not to light.
"""
from pathlib import Path

import numpy as np
from PIL import Image
from scipy.ndimage import binary_closing, binary_opening, gaussian_filter, sobel, uniform_filter1d

HERE = Path(__file__).resolve().parent
src = Image.open(HERE / "fjord-frame.png").convert("RGB")
W, H = 1600, 900
rgb = np.asarray(src.resize((W, H), Image.LANCZOS), dtype=np.float32) / 255.0
lum = rgb @ np.array([0.2126, 0.7152, 0.0722], dtype=np.float32)

# the ridge: per column, the first row from the top that turns dark (sky is bright, rock is dark)
sm = gaussian_filter(lum, 2.0)
horizon = None
ridge = np.full(W, H, dtype=np.int32)
for x in range(W):
    col = sm[:, x]
    sky = np.median(col[: int(H * 0.25)])
    below = np.where(col[int(H * 0.2):] < sky * 0.62)[0]
    ridge[x] = int(H * 0.2) + below[0] if len(below) else H
ridge = uniform_filter1d(ridge.astype(np.float32), 5).astype(np.int32)
# the sea horizon: the strongest change of brightness by row on the open-sea side
band = sm[int(H * 0.5):int(H * 0.85), int(W * 0.8):].mean(axis=1)
horizon = int(H * 0.5) + int(np.argmax(np.abs(np.diff(gaussian_filter(band, 1.5))))) + 1
print("horizon row", horizon, "of", H)

yy = np.arange(H)[:, None]
above_sea = yy < horizon - 2
mountain = (yy >= ridge[None, :]) & above_sea
# the foreground shore: dark, low, below the water's far edge
xx = np.arange(W)[None, :]
dark = sm < np.percentile(sm[int(H * 0.8):], 45)
shore = (yy > int(H * 0.885)) & dark
land = binary_opening(binary_closing(mountain | shore, iterations=3), iterations=2)

gx, gy = sobel(gaussian_filter(lum, 1.1), 1), sobel(gaussian_filter(lum, 1.1), 0)
mag = np.hypot(gx, gy)
mag = mag / np.percentile(mag[land], 99.3)
edges = np.clip(mag, 0, 1) * gaussian_filter(land.astype(np.float32), 1.5)
# the ridge line itself, always drawn
ridge_line = np.zeros((H, W), np.float32)
for x in range(W):
    r = ridge[x]
    if r < horizon - 2:
        ridge_line[max(0, r - 1): r + 2, x] = 1.0
edges = np.maximum(edges, gaussian_filter(ridge_line, 0.8) * 1.6)
edges = np.clip(edges, 0, 1) ** 0.8

out = np.zeros((H, W, 3), np.uint8)
out[..., 0] = (edges * 255).astype(np.uint8)
out[..., 1] = (gaussian_filter(land.astype(np.float32), 1.0) * 255).astype(np.uint8)
Image.fromarray(out).save(HERE.parent / "assets" / "scan.png", optimize=True)
prev = (rgb * 0.45 * 255).astype(np.uint8)
prev[..., 0] = np.maximum(prev[..., 0], out[..., 0])
prev[..., 1] = np.maximum(prev[..., 1], (out[..., 0] * 0.7).astype(np.uint8))
prev[..., 2] = np.maximum(prev[..., 2], (out[..., 1] * 0.25).astype(np.uint8))
Image.fromarray(prev).save(HERE / "scan-preview.jpg", quality=85)
print("land share", round(float(land.mean()), 3), "->", (HERE.parent / "assets" / "scan.png").stat().st_size // 1024, "KB")

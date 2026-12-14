"""Real Icelandic terrain as contour lines, for etching into the page's glass.

Source: ÍslandsDEM v1.0 (Náttúrufræðistofnun, CC BY 4.0) via Mapterhorn tiles, as float32 grids in
Web Mercator pixel space, made for the fly-over build (gudjon-fly/lab/dem/*.npy + *.json).
Mercator is conformal, so a small crop rendered pixel-for-pixel keeps true shapes.

    python lab/contours.py          -> assets/contour-<name>.png (white lines on transparent)

Each output is used as a CSS mask, so the page picks the line colour.
"""
import json
from pathlib import Path

import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
import numpy as np
from scipy.ndimage import gaussian_filter

DEM = Path("C:/dev/scrollcraft/builds/gudjon-fly/lab/dem")
OUT = Path(__file__).resolve().parent.parent / "assets"

# name, grid, lon0, lat0, lon1, lat1, level step (m), index every n, smoothing (px), output width
REGIONS = [
    ("esja", "southwest", -21.98, 64.13, -21.42, 64.33, 25, 4, 2.0, 2000),
    ("thingvellir", "southwest", -21.40, 64.05, -20.85, 64.30, 20, 5, 2.0, 2000),
    ("hnukur", "island", -17.10, 63.88, -16.35, 64.16, 50, 4, 1.2, 2000),
]


def merc_px(lon, lat, z, x0, y0, ts=512):
    n = 2 ** z
    x = (lon + 180) / 360 * n
    y = (1 - np.arcsinh(np.tan(np.radians(lat))) / np.pi) / 2 * n
    return (x - x0) * ts, (y - y0) * ts


def main():
    for name, grid, lo0, la0, lo1, la1, step, index, sigma, width in REGIONS:
        meta = json.loads((DEM / f"{grid}.json").read_text(encoding="utf-8"))
        g = np.load(DEM / f"{grid}.npy", mmap_mode="r")
        z, x0, y0 = meta["zoom"], meta["x0"], meta["y0"]
        ax0, ay1 = merc_px(lo0, la0, z, x0, y0)  # south-west corner (y grows south)
        ax1, ay0 = merc_px(lo1, la1, z, x0, y0)
        c0, c1, r0, r1 = int(ax0), int(np.ceil(ax1)), int(ay0), int(np.ceil(ay1))
        h = np.array(g[r0:r1, c0:c1], dtype=np.float32)
        h = gaussian_filter(np.nan_to_num(h, nan=0.0), sigma)
        hgt, wid = h.shape
        print(f"{name}: crop {wid}x{hgt} px, height {h.min():.0f} to {h.max():.0f} m")
        out_w = width
        out_h = round(width * hgt / wid)
        fig = plt.figure(figsize=(out_w / 100, out_h / 100), dpi=100)
        ax = fig.add_axes([0, 0, 1, 1])
        ax.set_axis_off()
        top = float(np.ceil(h.max() / step) * step)
        levels = np.arange(step, top + step, step)
        minor = [lv for i, lv in enumerate(levels, 1) if i % index]
        major = [lv for i, lv in enumerate(levels, 1) if not i % index]
        kw = dict(origin="upper", extent=(0, wid, hgt, 0), colors="white", antialiased=True)
        if minor:
            ax.contour(h, levels=minor, linewidths=0.55, **kw)
        if major:
            ax.contour(h, levels=major, linewidths=1.1, **kw)
        ax.contour(h, levels=[0.5], linewidths=1.6, **kw)  # the coastline
        ax.set_xlim(0, wid)
        ax.set_ylim(hgt, 0)
        dst = OUT / f"contour-{name}.png"
        fig.savefig(dst, transparent=True, dpi=100)
        plt.close(fig)
        peak = np.unravel_index(np.argmax(h), h.shape)
        plon = lo0 + (lo1 - lo0) * (peak[1] / wid)
        print(f"  -> {dst.name} {out_w}x{out_h}, {dst.stat().st_size // 1024} KB, peak {h.max():.0f} m near lon {plon:.3f}")


if __name__ == "__main__":
    main()

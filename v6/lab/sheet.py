"""Tile a folder of screenshots into one labelled contact sheet.

    python -I lab/sheet.py <folder> <out.jpg> [cols] [tile_width]
"""
import os
import sys
from pathlib import Path

from PIL import Image, ImageDraw

folder, out = Path(sys.argv[1]), sys.argv[2]
cols = int(sys.argv[3]) if len(sys.argv) > 3 else 3
tw = int(sys.argv[4]) if len(sys.argv) > 4 else 640
files = sorted(folder.glob("*.png"))
first = Image.open(files[0])
th = round(tw * first.height / first.width)
rows = (len(files) + cols - 1) // cols
sheet = Image.new("RGB", (tw * cols, th * rows), "black")
draw = ImageDraw.Draw(sheet)
for i, f in enumerate(files):
    im = Image.open(f).convert("RGB").resize((tw, th))
    x, y = (i % cols) * tw, (i // cols) * th
    sheet.paste(im, (x, y))
    draw.rectangle((x, y, x + 8 + 7 * len(f.stem), y + 16), fill=(0, 0, 0))
    draw.text((x + 4, y + 2), f.stem, fill=(255, 80, 255))
sheet.save(out, quality=80)
print(out, sheet.size, len(files), "frames")

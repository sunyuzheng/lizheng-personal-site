"""A guest's homepage portrait: the person cut out, the head at one size, the eyes on one line.

  python3 scripts/guest-portrait.py <photo> <key> [--face .46] [--dx 0] [--cy .605] [--lift 1] [--sat .9] [--tight]

Writes client/public/home/guests/<key>.webp, 480 square, on a clear ground: the page puts the colour
behind it (home.css, .guest img). Runs on this Mac (Vision); needs Pillow. It takes the largest face.
--lift above 1 brightens a picture shot dark; --tight drops dark background left between the hairs. The face itself is never altered.
"""

import argparse
import pathlib
import subprocess
import tempfile

from PIL import Image, ImageChops, ImageEnhance, ImageFilter

HERE = pathlib.Path(__file__).resolve().parent
SIZE = 960

a = argparse.ArgumentParser()
a.add_argument("photo")
a.add_argument("key")
a.add_argument("--face", type=float, default=0.46, help="face box width, as a share of the tile")
a.add_argument("--dx", type=float, default=0, help="shift to the right, as a share of the tile")
a.add_argument("--cy", type=float, default=0.605, help="centre of the face box, from the top")
a.add_argument("--lift", type=float, default=1)
a.add_argument("--sat", type=float, default=0.9)
a.add_argument("--tight", action="store_true")
o = a.parse_args()

with tempfile.TemporaryDirectory() as tmp:
    out = pathlib.Path(tmp) / "cut.png"

    def cutout(*mode):
        command = ["swift", str(HERE / "guest-cutout.swift"), o.photo, str(out), *mode]
        return subprocess.run(command, check=True, capture_output=True, text=True).stdout.splitlines()

    person = None
    if o.tight:
        cutout("person")
        person = Image.open(out).convert("RGBA").getchannel("A")
    faces = cutout()
    x, y, w, h = max((tuple(map(int, f.split())) for f in faces), key=lambda f: f[2])
    cut = Image.open(out).convert("RGBA")

rgb = cut.convert("RGB").point([round(255 * (i / 255) ** (1 / o.lift)) for i in range(256)] * 3)
rgb = ImageEnhance.Color(rgb).enhance(o.sat)
# One pixel in from the edge, so the old background leaves no rim.
mask = cut.getchannel("A")
if person:
    mask = ImageChops.darker(mask, person).point([max(0, min(255, (i - 100) * 2)) for i in range(256)])
mask = mask.filter(ImageFilter.MinFilter(3))
scale = o.face * SIZE / w
size = (round(cut.width * scale), round(cut.height * scale))
at = (round(SIZE * (0.5 + o.dx) - (x + w / 2) * scale), round(SIZE * o.cy - (y + h / 2) * scale))
tile, clear = Image.new("RGB", (SIZE, SIZE)), Image.new("L", (SIZE, SIZE))
tile.paste(rgb.resize(size, Image.LANCZOS), at)
clear.paste(mask.resize(size, Image.LANCZOS).filter(ImageFilter.GaussianBlur(1)), at)
tile.putalpha(clear)
dest = HERE.parent / f"client/public/home/guests/{o.key}.webp"
tile.resize((480, 480), Image.LANCZOS).save(dest, quality=84, method=6)
print(dest)

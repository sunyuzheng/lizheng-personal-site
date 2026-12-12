"""Rebuild the two landing pages' display fonts after pnpm install.

    uv run --with 'fonttools[woff]==4.61.1' scripts/subset-display-serif.py

The WOFF2 files are checked in. Neither the build nor the browser needs Python.
The lists contain the characters in serif display text at the default desktop
and phone layouts, in both languages. Update them when titles change. Keep
dynamic names out of these lists. The original Fontsource faces remain next in
the CSS font stack to supply any other characters on demand.

Source: @fontsource/noto-serif-sc 5.3.0, Noto Serif SC (Adobe 2017–2024).
The generated subsets retain the original outlines and are distributed under
SIL OFL 1.1. See client/display-serif/OFL.txt for the bundled license.
"""

import json
from pathlib import Path
from string import ascii_letters, digits

from fontTools import subset
from fontTools.merge import Merger
from fontTools.ttLib import TTFont

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / "node_modules/@fontsource/noto-serif-sc"
OUTPUT = ROOT / "client/display-serif"
TEXT = {
    ("home", 700): (
        ascii_letters
        + digits
        + " \u00a0·’→、一上下与业东个为么义书事二于五享亮人什从们件价会伦但位住何佘佛作你做公关兴"
        "几分刘创别到动十千博历原友变叙合同名后周嘉团在培士复夏多大奈如始孙学宇完定实宾"
        "小尔尚屠工差己师带幕度康开征径徐心怎性想感慧我戴所找技拉接改整文料新无是昶晓晟"
        "最有朋未末本术杜来查栋树样森楠樊次正毕济海消深淳清渊演灭煜理用田登的看真知破硅"
        "磊程突章第系线经统罗老职腾自艺萨董西要认训讯讲评识词话读谷资赚起超距路轮辨过这"
        "通郭都里重钱问队阱院陷雨需韦题魏龙越忙判断哪些，：？"
    ),
    ("home", 900): (
        " AI。一不东书了事二从代们件会伦佛做兴写出变员复天始孙学小就己带开征怕性想成我文"
        "本来楚次正清点煜用的目真立章第线罗自艺萨表西要课超问院需项，："
    ),
    ("city", 700): digits + " 亮在城年月正灯的起里",
    ("city", 900): digits + " ,一们在城学座建性我次点线论评赞超院，",
}


def sources(text, weight):
    # Later unicode ranges in Fontsource CSS take precedence where they overlap.
    pending = set(map(ord, text))
    ranges = json.loads((SOURCE / "unicode.json").read_text())
    for part, spec in reversed(ranges.items()):
        points = set()
        for entry in spec.split(","):
            ends = entry[2:].split("-")
            points.update(range(int(ends[0], 16), int(ends[-1], 16) + 1))
        if pending.intersection(points):
            pending -= points
            yield str(SOURCE / "files" / f"noto-serif-sc-{part.strip('[]')}-{weight}-normal.woff2")
    if pending:
        raise ValueError(f"Missing Unicode ranges for {pending}")


for (page, weight), text in TEXT.items():
    parts = list(sources(text, weight))
    font = Merger().merge(parts)
    # Preserve source dates so repeated generation produces identical assets.
    font.recalcTimestamp = False
    with TTFont(parts[0]) as original:
        font["head"].created = original["head"].created
        font["head"].modified = original["head"].modified
    options = subset.Options()
    options.name_IDs = ["*"]
    sub = subset.Subsetter(options=options)
    sub.populate(text=text)
    sub.subset(font)
    missing = set(map(ord, text)).difference(font.getBestCmap())
    if missing:
        raise ValueError(f"Missing glyphs for {missing}")
    family = f"LZ {page.title()} Serif"
    style = "Bold" if weight == 700 else "Black"
    for index, value in {
        1: family,
        2: style,
        3: f"{family} {style}",
        4: f"{family} {style}",
        6: f"{family.replace(' ', '')}-{style}",
        13: (SOURCE / "LICENSE").read_text(),
        16: family,
        17: style,
    }.items():
        font["name"].setName(value, index, 3, 1, 0x409)
    font.flavor = "woff2"
    path = OUTPUT / f"{page}-{weight}.woff2"
    font.save(path)
    print(path.name, len(font.getBestCmap()), "glyphs,", path.stat().st_size, "bytes")

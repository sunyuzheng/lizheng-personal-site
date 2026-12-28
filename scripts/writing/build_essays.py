#!/usr/bin/env python3
"""Build Yuzheng's own essays for /writing from the posts he wrote in Superlinear Academy.

The source is content/writing/essays/: source/<slug>.html is a post's body as Circle stores it, and
essays.json holds the page's own words, one entry per essay (title, date, the line shown in lists and
search results, a description of every picture) and the few changes a page outside the community needs
(pictures left out, lines and stretches that only made sense there). Run this locally after changing any of it:

    python3 scripts/writing/build_essays.py [--no-share-images]

It needs beautifulsoup4 and Pillow, ffmpeg for the clips, and Node with Playwright for the share
images (see scripts/books/render.mjs), and writes

    content/writing/essays/html/         each essay's body, plus articles.json, which
                                         scripts/essay-pages.ts wraps into pages during the build
    client/public/writing/essays/        web images (WebP), the clips and the share images

Commit both. The site build itself never runs this. A change that no longer finds its text stops the
build, so an edited post cannot silently lose or keep a line.
"""
from __future__ import annotations

import html
import io
import json
import re
import subprocess
import sys
import tempfile
import urllib.request
from pathlib import Path

from bs4 import BeautifulSoup, NavigableString, Tag
from PIL import Image, ImageOps

ROOT = Path(__file__).resolve().parents[2]
SRC = ROOT / "content/writing/essays"
OUT_HTML = SRC / "html"
PUBLIC = ROOT / "client/public/writing/essays"
RENDER = ROOT / "scripts/books/render.mjs"
WEB_WIDTH = 1400  # figures show at most 700 CSS pixels wide
COMMUNITY = "https://www.superlinear.academy/c/"
SITE = "https://www.lizheng.ai"

# A post in the community that has a page of its own on this site. Interview posts go to the guest's page.
HERE = {
    "posts/strategy-analysis": "/decks/strategy-analysis",
    "ai-resources/strategy-analysis": "/decks/strategy-analysis",
    "recording/liujia": "/guests/liu-jia",
    "recording/changxi": "/guests/changxi-zheng",
    "recording/orca": "/guests/jinjing-liang",
    "recording/xiachun": "/guests/chun-xia",
    "recording/davin-dong-how-ai-companies-hire": "/guests/davin-dong",
    "recording/cursor-ryo-builder": "/guests/ryo-lu",
    "ai-resources/cursor-ryo-builder": "/guests/ryo-lu",
}
# These lists point at the written companions in the community on purpose.
KEEP_COMMUNITY = {"video-podcast-workflow"}
PEOPLE = {"85c49778": "/guests/cooper-zhu"}
# Circle turns a file name typed in a post into a web address.
CODE_NAME = re.compile(r"^http://[\w.-]+\.(md|py|srt|txt|json|js|ts)/?$", re.I)


def load() -> dict:
    return json.loads((SRC / "essays.json").read_text(encoding="utf-8"))


def text_of(node: Tag) -> str:
    return node.get_text().replace("\xa0", " ").strip()


def link(anchor: Tag, slug: str, post: str, essays: dict[str, str]) -> None:
    """Point a link at this site where the page exists here, and drop the ones Circle made by mistake."""
    href = anchor.get("href", "")
    kinds = anchor.get("class") or []
    shown = anchor.get_text()
    if CODE_NAME.match(href) or (href.startswith("http://") and shown.strip().rstrip("/") == href[7:].rstrip("/")):
        anchor.unwrap()
        return
    if "mention" in kinds:
        anchor.string = shown.strip().lstrip("@")
        target = PEOPLE.get(href.rsplit("/", 1)[-1])
        if not target:
            anchor.unwrap()
            return
        href = target
    if "entity" in kinds:
        anchor.string = f"《{shown.strip().lstrip('#').strip()}》"
    if href.startswith(COMMUNITY) and href != post:
        path = href[len(COMMUNITY):].split("?")[0].strip("/")
        if path in essays:
            href = f"/writing/{essays[path]}"
        elif path in HERE and slug not in KEEP_COMMUNITY:
            href = HERE[path]
    if href.startswith(SITE):
        # /zh was the address of the Chinese pages before they moved to the root.
        href = re.sub(r"^/zh(?=/)", "", href[len(SITE):]) or "/"
    anchor.attrs = {"href": href}
    if href.startswith("http"):
        anchor["rel"] = "noopener"
        anchor["target"] = "_blank"


def web_image(source: bytes, target: Path) -> tuple[int, int]:
    image = ImageOps.exif_transpose(Image.open(io.BytesIO(source))).convert("RGB")
    if image.width > WEB_WIDTH:
        image = image.resize((WEB_WIDTH, round(image.height * WEB_WIDTH / image.width)), Image.LANCZOS)
    target.parent.mkdir(parents=True, exist_ok=True)
    image.save(target, "WEBP", quality=82, method=6)
    return image.size


def fetch(url: str) -> bytes:
    request = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"})
    with urllib.request.urlopen(request, timeout=120) as response:
        return response.read()


def figure(soup: BeautifulSoup, inner: str, caption: str = "", kind: str = "") -> Tag:
    opening = f'<figure class="{kind}">' if kind else "<figure>"
    note = f"<figcaption>{caption}</figcaption>" if caption else ""
    return BeautifulSoup(f"{opening}{inner}{note}</figure>", "html.parser").figure


def table(data: dict) -> str:
    head, *rows = data["rows"]
    cells = "".join(f'<th scope="col">{html.escape(c)}</th>' for c in head)
    body = "".join(
        f'<tr><th scope="row">{html.escape(row[0])}</th>' + "".join(f"<td>{html.escape(c)}</td>" for c in row[1:]) + "</tr>"
        for row in rows
    )
    # Five columns don't fit a phone: that table keeps its width and slides sideways.
    kind = "data many" if len(head) > 4 else "data long" if max(len(row[0]) for row in rows) > 20 else "data"
    note = data["caption"] + (f"。{data['note']}" if data.get("note") else "")
    return (
        f'<figure class="{kind}"><div class="table"><table><thead><tr>{cells}</tr></thead>'
        f"<tbody>{body}</tbody></table></div><figcaption>{html.escape(note)}</figcaption></figure>"
    )


def lift(node: Tag, block: Tag) -> None:
    """Take a picture or a video out of the paragraph it sits in and put it where the paragraph is cut."""
    paragraph = node.find_parent("p")
    if paragraph is None:
        node.replace_with(block)
        return
    after = [sibling.extract() for sibling in list(node.next_siblings)]
    node.extract()
    paragraph.insert_after(block)
    if any(text_of(x) if isinstance(x, Tag) else str(x).strip() for x in after):
        rest = BeautifulSoup("<p></p>", "html.parser").p
        for x in after:
            rest.append(x)
        block.insert_after(rest)
    if not text_of(paragraph):
        paragraph.decompose()


def body_of(entry: dict, essays: dict[str, str]) -> tuple[str, dict]:
    slug = entry["slug"]
    raw = (SRC / "source" / f"{slug}.html").read_text(encoding="utf-8").strip()
    for old, new in entry.get("replace", []):
        if raw.count(old) != 1:
            raise SystemExit(f"{slug}: found {raw.count(old)} times, expected once: {old[:60]}")
        raw = raw.replace(old, new.replace("@post", entry["post"]))
    raw = re.sub(r"\*\*(.+?)\*\*", r"<strong>\1</strong>", raw)
    # A stretch of the post, from one piece of its HTML up to another (or to the end), and what stands there instead.
    for start, until, instead in entry.get("cut", []):
        if raw.count(start) != 1:
            raise SystemExit(f"{slug}: found {raw.count(start)} times, expected once: {start[:60]}")
        begin = raw.index(start)
        end = raw.find(until, begin) if until else raw.rindex("</div>")
        if end < 0:
            raise SystemExit(f"{slug}: nothing after the cut reads {until[:60]}")
        raw = raw[:begin] + instead + raw[end:]
    soup = BeautifulSoup(raw, "html.parser")
    root = soup.div

    # Whole paragraphs that belong to the community page.
    for start in entry.get("drop", []):
        found = [p for p in root.find_all("p") if text_of(p).startswith(start.strip()) and p.parent is root]
        if len(found) != 1:
            raise SystemExit(f"{slug}: {len(found)} paragraphs start with {start}")
        found[0].decompose()
    if entry.get("drop_after"):
        first = next(p for p in root.find_all("p", recursive=False) if text_of(p) == entry["drop_after"])
        for node in [first, *list(first.next_siblings)]:
            node.extract()

    for anchor in root.find_all("a"):
        if "file" in (anchor.get("class") or []):
            continue
        link(anchor, slug, entry["post"], essays)

    images = root.find_all("img")
    kept = {int(n) for n in [*entry.get("images", {}), *entry.get("tables", {})]}
    dropped = set(entry.get("drop_images", []))
    if kept | dropped != set(range(1, len(images) + 1)) or kept & dropped:
        raise SystemExit(f"{slug}: {len(images)} pictures, described {sorted(kept)}, left out {sorted(dropped)}")
    figures = 0
    first_image = None
    for n, img in enumerate(images, 1):
        if n in dropped:
            holder = img.find_parent("p")
            img.decompose()
            if holder is not None and not text_of(holder) and not holder.find("img"):
                holder.decompose()
            continue
        if str(n) in entry.get("tables", {}):
            lift(img, BeautifulSoup(table(entry["tables"][str(n)]), "html.parser").figure)
            continue
        target = PUBLIC / slug / f"{n:02d}.webp"
        if not target.exists():
            web_image(fetch(img["src"]), target)
        with Image.open(target) as saved:
            width, height = saved.size
        share = re.search(r"width:\s*(\d+)%", img.get("style", ""))
        # `wide`: pictures whose text has to be read, shown at full width whatever the post did.
        small = n not in entry.get("wide", []) and (height > width * 1.15 or (share and int(share.group(1)) < 80))
        address = f"/writing/essays/{slug}/{target.name}"
        first_image = first_image or address
        alt = html.escape(entry["images"][str(n)])
        caption = ""
        following = img.find_next("p")
        block = figure(soup, f'<img src="{address}" alt="{alt}" width="{width}" height="{height}" loading="lazy" decoding="async">', kind="small" if small else "")
        lift(img, block)
        if n in entry.get("captions", []):
            line = block.find_next_sibling()
            if line is None or line.name != "p":
                raise SystemExit(f"{slug}: picture {n} has no caption line")
            caption = line.decode_contents().strip()
            block.append(BeautifulSoup(f"<figcaption>{caption}</figcaption>", "html.parser").figcaption)
            line.decompose()
        figures += 1

    videos = []
    for n, frame in enumerate(root.find_all("iframe"), 1):
        video = re.search(r"youtube\.com/embed/([\w-]+)", frame["src"]).group(1)
        title = entry["videos"][str(n)]
        videos.append({"id": video, "title": title})
        block = figure(
            soup,
            f'<a href="https://www.youtube.com/watch?v={video}" rel="noopener" target="_blank">'
            f'<img src="https://i.ytimg.com/vi/{video}/hqdefault.jpg" alt="{html.escape(title)}" width="480" height="360" loading="lazy" decoding="async">'
            f"<span>在YouTube看视频</span></a>",
            html.escape(title),
            "video",
        )
        holder = frame.find_parent("div", class_="embed") or frame
        holder.replace_with(block)

    for anchor in root.find_all("a", class_="file"):
        name = Path(anchor.get_text().strip()).stem
        clip = PUBLIC / slug / f"{name}.mp4"
        if not clip.exists():
            clip.parent.mkdir(parents=True, exist_ok=True)
            with tempfile.TemporaryDirectory() as tmp:
                original = Path(tmp) / "clip.mp4"
                original.write_bytes(fetch(anchor["href"]))
                scale = "scale='if(gt(iw,ih),min(1280,iw),540)':-2"
                subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(original), "-vf", scale, "-c:v", "libx264", "-crf", "27", "-maxrate", "1000k", "-bufsize", "2000k", "-preset", "slow", "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "96k", "-map_metadata", "-1", "-movflags", "+faststart", str(clip)], check=True)
                subprocess.run(["ffmpeg", "-v", "error", "-y", "-ss", "1", "-i", str(clip), "-frames:v", "1", "-q:v", "4", str(clip.with_suffix(".jpg"))], check=True)
        with Image.open(clip.with_suffix(".jpg")) as poster:
            width, height = poster.size
        address = f"/writing/essays/{slug}/{name}"
        label = entry.get("clips", {}).get(name)
        named = f' aria-label="{html.escape(label)}"' if label else ""
        block = figure(soup, f'<video controls playsinline preload="none" poster="{address}.jpg" width="{width}" height="{height}"{named}><source src="{address}.mp4" type="video/mp4"></video>', "", "small" if height > width else "")
        lift(anchor, block)
        if name in entry.get("captions", []):
            line = block.find_next_sibling("p")
            block.append(BeautifulSoup(f"<figcaption>{line.decode_contents().strip()}</figcaption>", "html.parser").figcaption)
            line.decompose()

    # Empty lines, empty headings and line breaks at the edges are layout of the old editor.
    for heading in root.find_all(["h2", "h3"]):
        for strong in heading.find_all("strong"):
            strong.unwrap()
        if text_of(heading) in ("", "正文"):
            heading.decompose()
    for node in root.find_all(["p", "li", "blockquote"]):
        for edge in (0, -1):
            while node.contents and ((isinstance(node.contents[edge], Tag) and node.contents[edge].name == "br") or (isinstance(node.contents[edge], NavigableString) and not node.contents[edge].strip())):
                node.contents[edge].extract()
    for node in root.find_all(["p", "li", "blockquote", "strong", "em"]):
        if not text_of(node) and not node.find(["img", "video", "figure"]):
            node.decompose()
    # One level of headings under the title, whichever level the post used.
    first = next((h for h in root.find_all(["h2", "h3"]) if not text_of(h).startswith("TL;DR")), None)
    if first is not None and first.name == "h3":
        for heading in root.find_all("h3"):
            heading.name = "h2"

    summary = next((n for n in root.find_all(["p", "h2", "h3"], recursive=False) if re.fullmatch(r"TL;?DR", text_of(n))), None)
    if summary is not None:
        box = BeautifulSoup('<section class="tldr" aria-label="这篇在讲什么"><h2>TL;DR</h2></section>', "html.parser").section
        parts = []
        for node in list(summary.next_siblings):
            if isinstance(node, NavigableString):
                continue
            if node.name in ("h2", "h3", "hr", "figure"):
                break
            parts.append(node)
            if node.name in ("ul", "ol"):
                break
        summary.insert_before(box)
        summary.decompose()
        for node in parts:
            box.append(node.extract())

    for node in root.find_all(True):
        if node.name in ("ol", "ul", "p", "h2", "h3", "li", "blockquote", "strong", "em"):
            start = node.get("start")
            node.attrs = {"start": start} if start and start != "1" else {}
    # A rule right before a heading, or at either end, says nothing the heading does not.
    for rule in root.find_all("hr"):
        following = rule.find_next_sibling()
        if following is None or following.name in ("h2", "hr") or rule.find_previous_sibling() is None:
            rule.decompose()
    out = "\n".join(str(n).strip() for n in root.contents if str(n).strip())
    leftover = re.search(r'class="(entity|mention|file|embed)|circle\.so|\*\*|style=', out)
    if leftover:
        raise SystemExit(f"{slug}: left in the page: {leftover.group(0)}")
    return out, {"figures": figures, "videos": videos, "image": first_image, "characters": len(re.sub(r"\s", "", BeautifulSoup(out, "html.parser").get_text()))}


def phrases(title: str) -> str:
    """A title breaks after its own punctuation while each part fits on a line, as on the page (essay-pages.ts)."""
    return "".join(f"<span>{html.escape(part)}</span>" for part in re.findall(r"[^：，｜？]+[：，｜？]*", title))


def share_page(title: str, line: str) -> str:
    head, _, tail = title.partition("｜")
    if not tail and "：" in title:
        head, _, tail = title.partition("：")
    size = 76 if len(head) <= 16 else 64 if len(head) <= 26 else 54
    second = f'<p>{html.escape(tail)}</p>' if tail else ""
    return f"""<!doctype html><html lang="zh-CN"><head><meta charset="utf-8">
<link href="https://fonts.googleapis.com/css2?family=Noto+Sans+SC:wght@500;700&family=Noto+Serif+SC:wght@700;900&display=block" rel="stylesheet">
<style>
html,body{{margin:0;padding:0}}body{{width:1200px;height:630px;overflow:hidden}}
.og{{width:1200px;height:630px;box-sizing:border-box;display:flex;flex-direction:column;justify-content:center;padding:0 96px;color:#f8f1e4;
background:radial-gradient(110% 90% at 92% -10%,#1a5132 0%,rgb(26 81 50/0) 60%),linear-gradient(180deg,#0f3d23 0%,#0b2f1b 100%)}}
h1,p{{word-break:keep-all;overflow-wrap:anywhere}}h1{{margin:0;font:900 {size}px/1.28 "Noto Serif SC",serif;letter-spacing:.01em;text-wrap:balance}}h1 span{{display:inline-block}}
p{{margin:24px 0 0;font:700 36px/1.45 "Noto Serif SC",serif;color:#8fd6a9;text-wrap:balance}}
.meta{{margin-top:44px;font:500 26px/1.6 "Noto Sans SC",sans-serif;color:rgb(248 241 228/.72)}}
</style></head><body><div class="og"><h1>{phrases(head)}</h1>{second}<div class="meta">{html.escape(line)}</div></div>
<script>
// A line may end between words, not inside one.
const words = new Intl.Segmenter("zh", {{ granularity: "word" }});
for (const node of document.querySelectorAll("h1 span, p")) {{
  const parts = [...words.segment(node.textContent)];
  node.textContent = "";
  for (const {{ segment, isWordLike }} of parts) {{ if (isWordLike && node.hasChildNodes() && !/[“‘「《（(]$/.test(node.textContent)) node.append(document.createElement("wbr")); node.append(segment); }}
}}
document.fonts.ready.then(()=>document.body.dataset.ready="1")</script></body></html>"""


def share_images(wanted: list) -> None:
    """Draw every share image with one browser; `wanted` holds (title, line under it, file)."""
    with tempfile.TemporaryDirectory() as tmp:
        pages = []
        for n, (title, line, _) in enumerate(wanted):
            source = Path(tmp) / f"{n}.html"
            source.write_text(share_page(title, line), encoding="utf-8")
            pages.append([str(source), str(source.with_suffix(".png"))])
        listing = Path(tmp) / "pages.json"
        listing.write_text(json.dumps(pages), encoding="utf-8")
        subprocess.run(["node", str(RENDER), "shots", str(listing), "1200", "630"], check=True, timeout=300)
        for (_, png), (_, _, target) in zip(pages, wanted):
            target.parent.mkdir(parents=True, exist_ok=True)
            Image.open(png).convert("RGB").save(target, "JPEG", quality=86, optimize=True, progressive=True)


def main() -> None:
    collection = load()
    OUT_HTML.mkdir(parents=True, exist_ok=True)
    PUBLIC.mkdir(parents=True, exist_ok=True)
    essays = {e["post"][len(COMMUNITY):]: e["slug"] for e in collection["articles"]}
    articles = []
    for entry in collection["articles"]:
        body, facts = body_of(entry, essays)
        (OUT_HTML / f"{entry['slug']}.html").write_text(body + "\n", encoding="utf-8")
        articles.append({k: entry[k] for k in ("slug", "title", "description", "date", "group", "post")} | ({"note": entry["note"]} if entry.get("note") else {}) | facts)
    if "--no-share-images" not in sys.argv:
        line = "孙煜征 · lizheng.ai"
        share_images([(e["title"], line, PUBLIC / e["slug"] / "og.jpg") for e in collection["articles"]]
                     + [(f"{collection['title']}：工作、AI、内容、生意，和做事的标准", line, PUBLIC / "og.jpg")])
    (OUT_HTML / "articles.json").write_text(json.dumps(articles, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    print(f"{len(articles)} essays, {sum(a['figures'] for a in articles)} figures, {sum(a['characters'] for a in articles)} characters")


if __name__ == "__main__":
    main()

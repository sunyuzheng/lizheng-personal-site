"""Read only public canonical answers and public project cards. Keep cache outside git.
python3 scripts/library/snapshot.py --cache /path/outside/repo
No Ops credentials, browser profile, raw user transcripts or external uploads.
"""

from pathlib import Path
import argparse, json, time, re, threading
from xml.etree import ElementTree as ET
from concurrent.futures import ThreadPoolExecutor
from bs4 import BeautifulSoup
import requests

HOST = "https://www.lizheng.ai"
BLOB = (
    "https://kwicxc1px65aokwa.public.blob.vercel-storage.com/community/wall/pages.json"
)
PATH = re.compile(r"/ask/\d{4}-\d{2}-\d{2}/[a-z0-9-]{1,205}")
ctx = threading.local()


def get(url):
    if not hasattr(ctx, "session"):
        ctx.session = requests.Session()
        ctx.session.headers.update(
            {"User-Agent": "LizhengSite/PublicIndex (www.lizheng.ai)"}
        )
    for attempt in range(4):
        time.sleep(0.13)
        try:
            r = ctx.session.get(url, timeout=20, allow_redirects=False)
            if r.status_code == 200:
                return r
            if r.status_code in (404, 410):
                return None
            if r.status_code == 429:
                time.sleep(20)
            raise RuntimeError(f"{url} HTTP {r.status_code}")
        except (RuntimeError, requests.RequestException):
            if attempt == 3:
                raise
            time.sleep(2**attempt)


def xml(path):
    root = ET.fromstring(get(HOST + path).content)
    for entry in root:
        loc = entry.findtext("{*}loc")
        if not loc.startswith(HOST + "/"):
            raise ValueError("Unexpected host")
        yield loc[len(HOST) :], entry.findtext("{*}lastmod") or ""


def store(file, data):
    tmp = file.with_suffix(".part")
    tmp.write_text(
        json.dumps(data, ensure_ascii=False, separators=(",", ":")), encoding="utf8"
    )
    tmp.replace(file)


def answer(item):
    path, modified = item
    target = cache / "ask" / (path[5:].replace("/", "_") + ".json")
    if target.exists() and not args.refresh:
        existing = json.loads(target.read_text())
        # A day-only lastmod can conceal an edit within the day.
        if (
            re.search(r"T\d{2}:\d{2}:\d{2}", modified)
            and existing.get("modified") == modified
        ):
            return existing
    r = get(HOST + path)
    if r is None:
        return {"path": path, "gone": True}
    dom = BeautifulSoup(r.content.decode("utf8"), "lxml")
    canonical = dom.select_one("link[rel=canonical]")
    if (
        not canonical
        or canonical["href"] != HOST + path
        or not dom.select_one("main #answer")
    ):
        raise ValueError(path + " inconsistent page")
    nodes = [
        node
        for tag in dom.select('script[type="application/ld+json"]')
        for node in json.loads(tag.string).get("@graph", [])
    ]
    web = next((n for n in nodes if n.get("@type") == "WebPage"), {})
    question = next((n for n in nodes if n.get("@type") == "Question"), {})
    flag = (
        r.headers.get("X-Robots-Tag", "")
        + " "
        + (dom.select_one('meta[name="robots"]') or {}).get("content", "")
    )
    ok = not re.search("noindex|none", flag, re.I)
    row = {
        "path": path,
        "modified": modified,
        "updated": web.get("dateModified", ""),
        "index": ok,
    }
    if ok:
        row.update(
            question=question.get("text") or dom.h1.get_text(" ", strip=True),
            summary=dom.select_one("#answer .summary").get_text(" ", strip=True)
            if dom.select_one("#answer .summary")
            else "",
            body=dom.select_one("#answer").get_text(" ", strip=True),
            sources=[
                {
                    "url": el["href"],
                    "id": el.parent.get("id", ""),
                    "label": el.get_text(" ", strip=True).rstrip(" ↗"),
                }
                for el in dom.select("a.source-title[href]")
            ],
            navigation=[a["href"] for a in dom.select(".reading a[href]")],
        )
    store(target, row)
    return row


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--cache", type=Path, required=True)
    parser.add_argument("--refresh", action="store_true")
    args = parser.parse_args()
    import os

    os.umask(0o077)
    cache = args.cache.resolve()
    if cache.is_relative_to(Path(__file__).resolve().parents[2]):
        raise ValueError("Use a directory outside the repository")
    cache.mkdir(exist_ok=True, parents=True, mode=0o700)
    (cache / "ask").mkdir(exist_ok=True, mode=0o700)
    wall = get(BLOB).json()
    assert wall["v"] == 1 and len(wall["pages"]) > 0
    store(cache / "wall.json", wall)
    days = [
        p
        for p, _ in xml("/ask/sitemap.xml")
        if re.fullmatch(r"/ask/sitemap/\d{4}-\d{2}-\d{2}\.xml", p)
    ]
    with ThreadPoolExecutor(max_workers=4) as pool:
        rows = dict(
            item
            for group in pool.map(lambda d: list(xml(d)), days)
            for item in group
            if PATH.fullmatch(item[0])
        )
        if not rows:
            raise ValueError("No public pages")
        store(cache / "ask-list.json", rows)
        print("Public pages", len(rows), "wall", len(wall["pages"]), flush=True)
        results = []
        for idx, row in enumerate(pool.map(answer, rows.items()), 1):
            if idx % 250 == 0:
                print("Checked", idx, flush=True)
            results.append(row)
    # Filtered revisions disappear from the next sitemap. Recheck their public
    # URLs before rewriting exclusions, otherwise they would alternate on/off.
    exclusions = (
        Path(__file__).resolve().parents[2]
        / "shared/ask-sitemap-exclusions.generated.ts"
    )
    if exclusions.exists():
        previous = json.loads(
            exclusions.read_text().split(" = ", 1)[1].strip().removesuffix(";")
        )
        for path in sorted(set(previous) - set(rows)):
            if not PATH.fullmatch(path):
                raise ValueError("Invalid previous exclusion")
            row = answer((path, ""))
            if row.get("index") is False:
                results.append(row)
    if any(r.get("gone") for r in results):
        print("Removed during snapshot", sum(bool(r.get("gone")) for r in results))
    keep = {
        r["path"][5:].replace("/", "_") + ".json" for r in results if r.get("index")
    }
    for old in (cache / "ask").glob("????-??-??_*.json"):
        if old.name not in keep and re.fullmatch(
            r"\d{4}-\d{2}-\d{2}_[a-z0-9-]+\.json", old.name
        ):
            old.unlink()
    store(cache / "questions.json", [r for r in results if r.get("index")])
    excluded = {
        r["path"]: r.get("updated", "") for r in results if r.get("index") is False
    }
    store(cache / "exceptions.json", excluded)
    print(
        "Excluded",
        len(excluded),
        "without exact timestamp",
        sum(not t for t in excluded.values()),
    )

"""Validate HTML from build and the two production renderers; do not count alias pages."""

from pathlib import Path
import json, re, sys, collections, csv
from urllib.parse import urlsplit, unquote
from lxml import html, etree
from inventory import load, store, HOST

D = Path(sys.argv[1]).resolve()
if D.is_relative_to(Path.cwd()):
    raise ValueError("Keep local output outside git")
dist = Path("dist/public")
dyn = D / "dynamic"


def xml(file):
    urls = [
        url[len(HOST) :]
        for url in etree.parse(file).findall(".//{*}loc")
        for url in [url.text]
        if url.startswith(HOST + "/")
    ]
    if len(urls) != len(set(urls)):
        raise ValueError(f"Duplicate URL in {file}")
    return set(urls)


static = xml(str(dist / "sitemap.xml"))
wall = xml(str(dyn / "wall/sitemap.xml"))
asks = set(load(D / "mapped-asks.json"))
assert not asks & load(D / "exceptions.json").keys()
answer_snapshot = {q["path"]: q["sources"] for q in load(D / "questions.json")}
assert set(answer_snapshot) == asks
labels = load("content/library/questions.json")
citations = 0
labelled = 0
series = load("content/library/series.json")
raw = load(D / "wall.json")["pages"]
byID = {p["id"]: p for p in raw}
posted = load(D / "posted.json")
byRoute = {"/wall/p/" + p["s"]: p for p in raw}
for name, _, parts in series:
    assert all("/wall/p/" + byID[key]["s"] in wall for key, _ in parts), name
    assert len({byID[key]["u"] for key, _ in parts if byID[key].get("u")}) <= 1, name
allids = [k for _, _, group in series for k, _ in group]
assert len(set(allids)) == len(allids)
routes = {
    "/": "home",
    "/wall": "wall",
    "/ideas": "ideas",
    "/courses": "courses",
    "/about": "about",
}
routes.update({"/guests/" + g["slug"]: "guests" for g in load(D / "guests.json")})
for path in sorted(static):
    for prefix, key in [
        ("/writing/statsig", "articles"),
        ("/book/growth-data-analytics-playbook", "book"),
        ("/decks/", "decks"),
        ("/topics", "topics"),
    ]:
        if path.startswith(prefix):
            routes[path] = key
for path in sorted(wall):
    routes[path] = (
        "projects"
        if path.startswith("/wall/p/")
        else "makers"
        if path.startswith("/wall/m/")
        else "directory"
        if path == "/wall/makers"
        else "hubs"
    )
for path in sorted(asks):
    routes[path] = "answers"


def file(p):
    base = dyn if p in wall or p in asks or p.startswith("/wall/") else dist
    return base / ("wall-app" if p == "/wall" else p.lstrip("/")) / "index.html"


def local(url):
    u = urlsplit(url)
    if u.netloc and u.netloc != "www.lizheng.ai":
        return
    if u.scheme not in ("", "https"):
        return
    return u


errors = []
edges = []
ids = {}
incoming = collections.Counter()
fields = "appearance guide passages questions speaker parallel case chapter episode edition comparison decision timeline shared tools signal history question byline portfolio study idea profile course home".split()
rows = []
c = collections.defaultdict(collections.Counter)
members = set()
chapters = 0
for p, kind in routes.items():
    h = file(p).read_text()
    d = html.fromstring(h)

    def check(cond, msg):
        if not cond:
            errors.append([p, msg])

    canon = d.xpath('//link[@rel="canonical"]/@href')
    check(canon == [HOST + p], canon)
    check(p in static | wall | asks, "sitemap")
    check(len(d.xpath("//h1")) == 1, "h1")
    check(len(d.xpath("/html/head/title[text()]")) == 1, "title")
    check(any(d.xpath('//meta[@name="description"]/@content')), "description")
    check(
        "noindex" not in "".join(d.xpath('//meta[@name="robots"]/@content')), "robots"
    )
    structured = [
        json.loads(s) for s in d.xpath('//script[@type="application/ld+json"]/text()')
    ]
    check(structured, "ld+json")
    ids[p] = set(d.xpath("//*[@id]/@id"))
    ev = collections.Counter(d.xpath("//*[@data-evidence]/@data-evidence"))
    if kind == "guests":
        check(ev["guide"] == 1, "specific guide")
    if kind in ["articles", "book", "decks"]:
        check(ev["study"] == 1, "reader exercise")
    if kind == "projects":
        x = byRoute[p]
        if x["id"] in allids:
            check(ev["history"] == 1, "history")
        for href in d.xpath('//*[@data-evidence="signal"]/a/@href'):
            check(unquote(href.split("text=")[-1]) in posted[str(x["id"])], "signal")
    if kind == "makers":
        linked = d.xpath('//*[@data-evidence="portfolio"]//ol//a/@href')
        check(
            len(linked) >= 3 and len({byRoute[a]["a"] for a in linked}) == 1, "byline"
        )
        check(all(byRoute[a]["u"] == p.split("/")[-1] for a in linked), "identity")
        members.update(linked)
    if kind == "answers":
        chapters += ev["chapter"]
        citations += len(d.xpath('//a[@class="cite"]'))
        expected = [(s["id"], s["url"]) for s in answer_snapshot[p]]
        found = [
            (a.getparent().get("id"), a.get("href"))
            for a in d.xpath('//a[@class="source-title"]')
        ]
        check(found == expected, "turn, order or source changed")
        if p in labels and d.find(".//title").text.startswith(labels[p]):
            labelled += 1
        for a in d.xpath('//a[@class="cite"]/@href'):
            check(a[1:] in ids[p], a)
    marked = d.xpath("//*[@data-evidence]//a/@href | //a[@data-evidence]/@href")
    selected = set(marked)
    if kind in (
        "guests",
        "ideas",
        "projects",
        "makers",
        "directory",
        "topics",
        "answers",
    ):
        selected.update(
            d.xpath(
                '//a[starts-with(@href,"/guests/") or starts-with(@href,"/decks/") or starts-with(@href,"/ideas") or starts-with(@href,"/wall/p/") or starts-with(@href,"/wall/m/")]/@href'
            )
        )
    for href in selected:
        u = local(href)
        if u is None:
            continue
        dest = u.path or p
        if dest != p:
            incoming[dest] += 1
        edges.append((p, dest, unquote(u.fragment)))
    source_count = len(d.xpath('//li[@class="source"]'))
    values = {t: int(ev[t] > 0) for t in fields}
    if kind == "answers":
        values["body"] = int(
            any(
                ev[t]
                for t in ("comparison", "decision", "timeline", "chapter", "shared")
            )
        )
    elif kind == "projects":
        values["body"] = int(any(ev[t] for t in ("signal", "history", "decision")))
    else:
        values["body"] = int(
            any(
                ev[t]
                for t in (
                    "guide",
                    "idea",
                    "study",
                    "portfolio",
                    "profile",
                    "course",
                    "home",
                )
            )
        )
    values["any"] = int(bool(ev))
    values["refs"] = source_count
    values["n"] = 1
    c[kind].update(values)
    rows.append({"type": kind, "url": p, **values})
for p, target, frag in edges:
    if (
        target not in ids
        and target not in static
        and target not in ("/ask", "/guests", "/decks")
    ):
        errors.append((p, "missing " + target))
    elif frag and (frag not in ids.get(target, set())):
        if (
            not file(target).exists()
            or ('id="' + frag + '"') not in file(target).read_text()
        ):
            errors.append((p, "anchor " + target + "#" + frag))
for p, kind in routes.items():
    if kind == "makers" and not incoming[p]:
        errors.append((p, "unlinked"))
for paged in dyn.glob("wall/**/*?page=*/index.html"):
    s = paged.read_text()
    if "noindex" not in s:
        errors.append((str(paged), "page indexable"))
result = {
    "pages": len(rows),
    "counts": {k: {t: n for t, n in r.items() if n} for k, r in c.items()},
    "errors": errors,
    "linked": len(edges),
    "portfolioPosts": len(members),
    "chapterRefs": chapters,
    "citationAnchors": citations,
    "editedTitles": labelled,
    "series": len(series),
    "seriesPosts": len(allids),
    "noindex": len(load(D / "exceptions.json")),
    "wallMapped": len(wall),
    "qaMapped": len(asks),
}
store(D / "coverage.json", result)
with (D / "coverage.csv").open("w", encoding="utf-8-sig") as f:
    csvout = csv.DictWriter(f, fieldnames=rows[0].keys())
    csvout.writeheader()
    csvout.writerows(rows)
print(json.dumps({**result, "errors": errors[:5]}, ensure_ascii=False))
if errors:
    raise ValueError(str(len(errors)) + " QA issues")

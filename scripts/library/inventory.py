"""Private build workspace only. Join immutable public records to pages, never deploy this database."""

from pathlib import Path
from collections import Counter, defaultdict
from urllib.parse import urlsplit, parse_qs, unquote
import json, re, sqlite3, hashlib, sys, subprocess
from snapshot import HOST, store


def source_key(url):
    try:
        u = urlsplit(url)
    except ValueError:
        return ""
    if u.scheme != "https" or u.username or u.password:
        return ""
    if u.netloc in ("www.youtube.com", "youtube.com", "m.youtube.com", "youtu.be"):
        if u.netloc == "youtu.be":
            match = re.fullmatch(r"/([a-zA-Z0-9_-]{11})/?", u.path)
        elif u.path == "/watch":
            ids = parse_qs(u.query, keep_blank_values=True).get("v", [])
            if len(ids) != 1:
                return ""
            match = re.fullmatch(r"([a-zA-Z0-9_-]{11})", ids[0])
        else:
            match = re.fullmatch(
                r"/(?:shorts|embed|live)/([a-zA-Z0-9_-]{11})/?", u.path
            )
        return "yt:" + match.group(1) if match else ""
    return u.netloc.lower() + unquote(u.path.rstrip("/"))


def clock(url):
    t = parse_qs(urlsplit(url).query).get("t", [""])[0]
    return int(t.rstrip("s")) if re.fullmatch(r"\d+s?", t) else None


def load(path):
    return json.loads(Path(path).read_text())


def run(cache, oc):
    pin = load("shared/guest-catalog-pin.json")
    assert (
        hashlib.sha256((oc / "release-manifest.json").read_bytes()).hexdigest()
        == pin["manifest_sha256"]
    )
    manifest = load(oc / "release-manifest.json")
    assert manifest["intended_visibility"] == "public"
    files = {x["path"]: x["sha256"] for x in manifest["files"]}
    for path, sha in files.items():
        if (
            path.startswith(("catalog/", "corpus/"))
            and hashlib.sha256((oc / path).read_bytes()).hexdigest() != sha
        ):
            raise ValueError(path)
    db = sqlite3.connect(cache / "library.sqlite")
    db.executescript("""
      DROP TABLE IF EXISTS material; DROP TABLE IF EXISTS edge;
      CREATE TABLE material(id TEXT PRIMARY KEY,kind TEXT,title TEXT,day TEXT,url TEXT,author TEXT,access TEXT,source TEXT,body TEXT);
      CREATE TABLE edge(origin TEXT,relation TEXT,destination TEXT,proof TEXT);
    """)

    def node(*values):
        db.execute("INSERT OR REPLACE INTO material VALUES(?,?,?,?,?,?,?,?,?)", values)

    def edge(*values):
        db.execute("INSERT INTO edge VALUES(?,?,?,?)", values)

    index = defaultdict(set)

    def attach(url, uid):
        if source_key(url):
            index[source_key(url)].add(uid)

    texts = Counter()
    oc_ids = set()
    for fn in sorted((oc / "catalog").glob("*.jsonl")):
        for row in map(json.loads, fn.open()):
            k = fn.stem
            identifier = k + "/" + row["id"]
            url = row.get("url", "")
            raw = ""
            for ref in ("corpus_path", "dialogue_path", "companion_path"):
                path = row.get(ref)
                if not path or path not in files:
                    continue
                oc_ids.add(path)
                if path.endswith(".json"):
                    body = "\n".join(
                        str(x.get("start_seconds", "")) + " " + x["text"]
                        for x in load(oc / path).get("units", [])
                    )
                else:
                    body = (oc / path).read_text().split("\n---\n", 1)[-1]
                raw += body + "\n"
                edge(identifier, "text", path, ref)
            node(
                identifier,
                k,
                row.get("title", row.get("parent_post_title", "")),
                str(row.get("published_at", ""))[:10],
                url,
                row.get("original_author", row.get("author", "")),
                row.get("source_visibility", "unspecified"),
                row.get("license", ""),
                raw,
            )
            if raw:
                texts[k] += 1
            if k not in (
                "community-comments",
                "english-translations",
                "conversation-excerpts",
            ):
                attach(url, identifier)
    for path in files:
        if (
            not path.startswith("corpus/")
            or path in oc_ids
            or not path.endswith((".md", ".json", ".txt", ".srt", ".vtt"))
        ):
            continue
        node(
            path,
            "other-corpus",
            Path(path).stem,
            "",
            "",
            "",
            "",
            "",
            (oc / path).read_text(),
        )
        oc_ids.add(path)
    for work in load(oc / "catalog/works.json")["works"]:
        keys = {
            source_key(x["url"]) for x in work["editions"] if x["kind"] == "edition"
        } - {""}
        for k in keys:
            for peer in keys - {k}:
                edge(k, "edition", peer, work["work_id"])
    guest = load(cache / "guests.json")
    for g in guest:
        route = "/guests/" + g["slug"]
        node(
            route,
            "guest",
            g["guest_name"],
            g.get("interview_date", ""),
            HOST + route,
            "",
            "public",
            g["entity_id"],
            g.get("guest_bio", ""),
        )
        for e in g["episodes"]:
            key = source_key(e["url"])
            edge(route, "appears", key, e["title"])
            attach(e["url"], route)
            for c in e.get("notes", {}).get("chapters", []):
                edge(key, "chapter", c["title"], str(c["seconds"]))
    for f in Path("content/decks/pages").glob("*.json"):
        d = load(f)
        for s in d["slides"]:
            route = d["page"] + "#slide-" + str(s["n"])
            body = "\n".join(
                [str(s.get("notes", ""))]
                + [b.get("text", "") for b in s.get("blocks", [])]
            )
            node(
                route,
                "slide",
                s.get("title") or "",
                d["capturedAt"],
                HOST + route,
                "",
                "public",
                str(f),
                body,
            )
            for r in s.get("links", []):
                u = r.get("href", r.get("url", "")) if isinstance(r, dict) else str(r)
                if source_key(u):
                    edge(route, "refers", source_key(u), u)
    wall = load(cache / "wall.json")
    posted = load(cache / "posted.json") if (cache / "posted.json").exists() else {}
    for row in wall["pages"]:
        path = "/wall/p/" + row["s"]
        body = posted.get(str(row["id"]), row["x"])
        node(
            path,
            "project",
            row["n"],
            row["d"],
            HOST + path,
            row["a"],
            "public",
            str(row["id"]),
            body,
        )
        if row.get("u"):
            edge(path, "maker", "/wall/m/" + row["u"], "City")
        for topic in row["t"]:
            edge(path, "tag", topic, "Circle")
        attach(
            "https://www.superlinear.academy/c/share-your-projects/" + row["s"], path
        )
    for row in load(cache / "questions.json"):
        path = row["path"]
        node(
            path,
            "ask",
            row["question"],
            path[5:15],
            HOST + path,
            "",
            "public",
            row["updated"],
            row["body"],
        )
        for s in row["sources"]:
            key = source_key(s["url"])
            if key:
                edge(path, "cites", key, s["id"] + "|" + str(clock(s["url"]) or ""))
    for k, ids in index.items():
        for item in ids:
            edge(k, "represents", item, "URL")
    db.executescript(
        "CREATE INDEX from_node ON edge(origin,relation); CREATE INDEX to_node ON edge(destination,relation);"
    )
    db.commit()
    stats = {
        "pin": pin["commit"],
        "materials": {
            kind: {"records": n, "text": t, "characters": length}
            for kind, n, t, length in db.execute(
                "SELECT kind,count(*),sum(length(body)>0),sum(length(body)) FROM material GROUP BY kind"
            )
        },
        "files": len(oc_ids),
        "edges": dict(
            db.execute("SELECT relation,count(*) FROM edge GROUP BY relation")
        ),
    }
    stats["questionMatch"] = db.execute(
        "SELECT count(distinct c.origin) FROM edge c JOIN edge e ON e.origin=c.destination and e.relation='represents' where c.relation='cites'"
    ).fetchone()[0]
    store(cache / "stats.json", stats)
    print(
        "Scanned",
        stats["files"],
        "distinct corpus files. Evidence:",
        stats["edges"],
        "questions matched",
        stats["questionMatch"],
    )
    db.close()


if __name__ == "__main__":
    cache, context = (Path(x).resolve() for x in sys.argv[1:])
    if cache.is_relative_to(Path(__file__).resolve().parents[2]):
        raise ValueError("Use a directory outside the repository")
    subprocess.run(
        [
            "node",
            "--import",
            "tsx",
            "--input-type=module",
            "-e",
            'import {guestDirectory} from "./shared/guest-data.ts"; console.log(JSON.stringify(guestDirectory()))',
        ],
        check=True,
        stdout=(cache / "guests.json").open("w"),
    )
    run(cache, context)

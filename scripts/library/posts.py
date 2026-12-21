"""Read public project text solely for local review. Exclude all other spaces and non-wall records."""

import json, requests, re, time
from pathlib import Path
import sys, os

os.umask(0o077)
root = Path(sys.argv[1]).resolve()
if root.is_relative_to(Path(__file__).resolve().parents[2]):
    raise ValueError("Do not cache posts inside the repository")
posts = {p["id"]: p for p in json.load(open(root / "wall.json"))["pages"]}
key = os.environ["CIRCLE_V2_TOKEN"]
s = requests.Session()


def words(node):
    if isinstance(node, list):
        return "".join(words(c) for c in node)
    if not isinstance(node, dict):
        return ""
    if node.get("type") == "text":
        return node.get("text", "")
    return words(node.get("content", [])) + (
        "\n" if node.get("type") in ("paragraph", "heading", "hardBreak") else ""
    )


out = {}
for i in range(1, len(posts) // 100 + 5):
    r = s.get(
        "https://app.circle.so/api/admin/v2/posts",
        params=dict(space_id=1391825, status="published", per_page=100, page=i),
        headers={
            "Authorization": "Bearer " + key,
            "User-Agent": "Mozilla/5.0",
            "Accept": "application/json",
        },
        allow_redirects=False,
        timeout=28,
    )
    if r.status_code != 200:
        raise RuntimeError("Community API unavailable")
    doc = r.json()
    for p in doc["records"]:
        if (
            p["id"] not in posts
            or p.get("status") != "published"
            or p.get("slug") != posts[p["id"]]["s"]
        ):
            continue
        b = words((p.get("tiptap_body") or {}).get("body"))
        b = re.sub(
            r"https?://\S+|\S+@\S+|(?:\+?\d[ -]?){10,}|(?i:微信|wechat|vx|wx|weixin)[号：: ]*\w+",
            " ",
            b,
        )
        if b.strip():
            out[p["id"]] = b
    print(i, len(out), flush=True)
    if not doc.get("has_next_page"):
        break
    time.sleep(1.2)
else:
    raise RuntimeError("Unexpected pagination. Verify the space and wall snapshot")
(root / "posted.json").write_text(json.dumps(out, ensure_ascii=False))
print("Matched", len(out), "of", len(posts), "characters", sum(map(len, out.values())))

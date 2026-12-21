"""Compile the verified public edges. The deployable modules never include Q&A
text, raw post bodies, private identifiers, account profiles, or transcripts."""

from inventory import Path, load, store, clock, source_key
from collections import defaultdict
import sqlite3, json, re, sys
from collections import Counter
import unicodedata

ROOT = Path("shared/library")
classify = load("content/library/decisions.json")
rules = [(key, re.compile(pattern, re.I)) for key, pattern, *_ in classify]


def topics(text):
    return [k for k, p in rules if p.search(text)]


# Only applications explicitly named in public project reports. No inference of
# expertise, sponsorship, work history or technology adoption from a mention.
tools = "Claude Code|Codex|Cursor|Gemini|Supabase|Flutter|Whisper|SwiftUI|Vercel|Next.js|React Native|LangChain|OpenClaw|ComfyUI|Obsidian|Notion|Figma|TypeScript|Three.js|FastAPI|SQLite|PostgreSQL|Android Studio|Firebase|Playwright|Telegram|Raspberry Pi|n8n|Dify|Streamlit|Pinecone|Ollama|ElevenLabs|App Store Connect|Cloudflare|Docker|GPT-Image|Lovable|Remotion|FFmpeg|Unity|Godot|WorkBuddy|DeepSeek|ChatGPT|Replit|Qwen|Manus|Xcode|LangGraph|Python|PyTorch|Gradio|Bubble|Tailwind CSS|Stable Diffusion|Supabase|PaddleOCR|Hugging Face|Claude|OpenAI|Midjourney|Stripe|VibeVoice|Bun".split(
    "|"
)
matches = {v.lower(): v for v in tools}
tool_re = re.compile(
    r"(?<![A-Za-z0-9])(" + "|".join(map(re.escape, tools)) + r")(?![A-Za-z0-9])", re.I
)
focus = [
    ("job", "面试与求职", "面试|找工作|找工|求职|简历|求职信|应聘"),
    ("promotion", "升职与职业选择", "升职|晋升|职级|升迁"),
    ("advice", "怎样判断一条建议", "建议|过来人"),
    ("manager", "和上级的分歧", "领导|上司|老板|manager|上级"),
    ("people", "管理团队", "团队管理|管理者|带团队|管理员工|管理能力"),
    ("social", "工作中的人际关系", "人脉|人际|社交|networking|关系网|交流|沟通"),
    ("time", "时间与精力", "拖延|时间管理|精力|执行力|注意力|自律|时间分配|坚持"),
    ("income", "工作与收入", "工资|收入|加薪|薪资|薪酬|挣钱|赚钱"),
    ("motivation", "选择与行动", "焦虑|意义|动力|内耗|选择|迷茫|热爱|行动力"),
    ("school", "读书和专业选择", "读博|研究生|博士|大学|专业选择|留学|读研|实习"),
    (
        "skills",
        "工作中怎么积累能力",
        "能力|成长|技能|技能树|竞争力|经验|积累|进步|复利",
    ),
    ("begin", "开始接触AI", "人工智能|怎么用AI|AI时代|AI时代|AI发展|AI相关|AI方向"),
    (
        "buildtool",
        "开发一个工具",
        "插件|工具|开发|编程|代码|程序员|软件|网站|小程序|开发者",
    ),
    ("collaboration", "怎样合作", "合作|合伙人|合伙|搭档|共同创业"),
    ("city", "在哪座城市生活和工作", "数字游民|回国|硅谷|海外|国内|美国工作|移居"),
    ("trust", "家庭和工作的取舍", "家庭|孩子|父母|生活平衡|生育|陪伴|平衡工作"),
    ("freedom", "财务与人生规划", "财富|财务|自由|退休|投资|理财|人生|存款"),
    ("learning2", "怎样学得更好", "学习|自学|练习|阅读|训练|入门|教程"),
    ("agent", "编程工具与Agent", "Agent|coding|codex|cursor|多智能体"),
    ("author", "做内容和表达", "写作|文案|创作|公众号|口播|自媒体|个人IP|播客"),
    ("restart", "重新开始的职业选择", "重新开始|职业选择"),
    ("compound", "复利与长期积累", "复利"),
    ("kids", "AI时代的教育", "ai时代的教育"),
    ("judgment", "怎样作出判断", "判断|决策|选择|比较|认知|分辨|思考|区分"),
]
labels = {
    "ab": "实验结果",
    "attribution": "营销归因",
    "retention": "用户留存",
    "metric": "增长指标",
    "models": "产品收费",
    "market": "获客渠道",
    "aiapp": "AI产品",
    "prototype": "验证需求",
    "side": "副业起步",
    "startup": "创业选择",
    "fde": "企业交付",
    "rag": "个人知识库",
    "orca": "多个Agent的协作",
    "workflow": "自动化工作流",
    "code": "AI编程",
    "engineering": "团队采用AI",
    "verify": "核对AI输出",
    "forecast": "练习判断",
    "work": "工作有没有价值",
    "education": "孩子的教育",
    "learning": "怎样检验学习",
    "creator": "内容创作",
    "homepage": "个人主页",
    "career": "职业选择",
    "life": "人生选择",
    "data": "数据分析",
    "build": "使用AI工具",
    **{k: t for k, t, _ in focus},
}


def describe(q):
    hit = topics(q)
    more = [k for k, t, p in focus if re.search(p, q, re.I)]
    return hit, (
        more + hit
        if more and (not hit or hit[0] in ("life", "career", "build", "learning"))
        else hit + more
    )


def module(name, symbol, data, shape):
    rows = [
        json.dumps(k, ensure_ascii=False)
        + ":"
        + json.dumps(v, ensure_ascii=False, separators=(",", ":"))
        for k, v in sorted(data.items())
    ]
    txt = (
        "// Generated from public sources by scripts/library/compile.py. Do not edit.\n"
        + shape
        + "\nexport const "
        + symbol
        + ": Record<string, Entry> = {\n"
        + ",\n".join(rows)
        + "\n};\n"
    )
    root = ROOT / (name + ".generated.ts")
    root.write_text(txt)
    print(name, len(rows), len(txt.encode()) // 1024, "KiB")


def clean(s, n=76):
    s = " ".join(s.split())
    return s if len(s) <= n else s[:n].rstrip("，。；： ") + "…"


# These literal phrases mark places to read in the public original. No
# conclusions about adoption, revenue, results, or milestones are inferred.
signals = {
    "feedback": r"用户的反馈|用户反馈|大家的反馈|收到的反馈|给我的反馈|大家的建议|收到了一些反馈|朋友们的反馈|同学们的反馈",
    "payment": r"第一笔收入|第一个付费用户|第一位付费用户|第一次收到付款|付费用户|第一笔订单|第一笔付费|付费下载|第一个付费客户|自然购买|付费转化率|第一单",
    "change": r"这次更新|这次迭代|上一个版本|上个版本|上一版|新版本|第二版|第三版|第四版|新增了|修复了|这次改进|和第一版相比",
    "release": r"正式上线|正式发布|上架了|上架 App Store|已经上线|已上线|开源了|发布到 Product Hunt|正式上架|已上架|首次发布",
    "test": r"内测用户|第一批用户|内测反馈|种子用户|用户访谈|第一批种子用户|真实用户|目标用户|冷启动|早期用户",
    "cost": r"推理成本|调用成本|每月成本|每个月的成本|服务器成本|使用成本|每次调用|部署成本|获客成本|运营成本|运行成本|API 成本|API成本|订阅费用|开发成本|时间成本",
    "problem": r"遇到的问题|踩过的坑|遇到的困难|最难的部分|遇到的坑|最大的挑战|最大的教训|踩了一个坑|踩了很多坑|踩坑记录|踩坑经验|遇到了一个问题|遇到一个问题",
}


def main(cache, oc):
    if cache.is_relative_to(Path.cwd()) or not (cache / "library.sqlite").is_file():
        raise ValueError("Run inventory.py outside repository first")
    db = sqlite3.connect(cache / "library.sqlite")
    ex = db.execute
    guests = load(cache / "guests.json")
    wall = load(cache / "wall.json")["pages"]
    posts = load(cache / "posted.json")
    if not posts:
        raise ValueError("Missing verified post text")
    questions = load(cache / "questions.json")
    if len(posts) < len(wall) * 0.9 or set(posts) - {str(p["id"]) for p in wall}:
        raise ValueError("Post snapshot is incomplete or stale")
    keys = defaultdict(list)
    episodes = {}
    names = {}
    for g in guests:
        names[g["slug"]] = g["guest_name"]
        for e in g["episodes"]:
            k = source_key(e["url"])
            keys[k].append(g["slug"])
            episodes[k] = e
    aliases = {}
    for work in load(oc / "catalog/works.json")["works"]:
        ids = {source_key(a["url"]) for a in work["editions"] if a["kind"] == "edition"}
        listed = ids & set(episodes)
        if len(listed) == 1:
            for alias in ids - listed:
                if alias:
                    aliases[alias] = next(iter(listed))
    wallmap = {
        "www.superlinear.academy/c/share-your-projects/" + p["s"]: p
        for p in wall
        if str(p["id"]) in posts
    }
    guestQuestions = defaultdict(list)
    postQuestions = defaultdict(list)
    byPage = {}
    reverse = defaultdict(set)
    allLabels = {}
    topics_by_q = {}
    anchors = defaultdict(dict)
    all_cited = set()
    seen_text = {}
    for row in questions:
        path = row["path"]
        hit, d = describe(row["question"])
        topics_by_q[path] = hit
        topic = d[0] if d else ""
        topic = {
            "/ask/2026-10-20/career-restart": "restart",
            "/ask/2026-11-16/ai-education": "kids",
            "/ask/2026-12-10/compound-interest": "compound",
            "/ask/2026-10-09/choose-coding-agent": "agent",
        }.get(path, topic)
        allLabels[path] = topic
        qkeys = set()
        for s in row["sources"]:
            src = source_key(s["url"])
            if not src:
                continue
            k = aliases.get(src, src)
            all_cited.add(k)
            first = s["id"].startswith("source-") and k not in qkeys
            if first:
                qkeys.add(k)
                reverse[k].add(path)
                if k in wallmap:
                    postQuestions[wallmap[k]["s"]].append([path, topic])
            if k not in episodes:
                continue
            e = episodes[k]
            t = clock(s["url"]) if k == src else None
            chapter = None
            if t is not None:
                candidates = [
                    c
                    for c in e.get("notes", {}).get("chapters", [])
                    if c["seconds"] <= t
                ]
                if candidates and t - candidates[-1]["seconds"] <= 1500:
                    chapter = candidates[-1]
            for slug in keys[k] if first else []:
                guestQuestions[slug].append((path, k, topic, t, chapter, src != k))
            if chapter and k.startswith("yt:"):
                anchors[k][t] = [chapter["time"], clean(chapter["title"])]
        byPage[path] = qkeys
    # Distinct public questions that actually share citations, a stricter condition
    # than approximate similarity or a repeated word. Keep raw questions out of git.
    ask = {}
    possible_duplicates = []
    groups = defaultdict(list)
    for row in questions:
        path = row["path"]
        topic = allLabels[path]
        norm = re.sub(r"\W", "", unicodedata.normalize("NFKC", row["question"]).lower())
        if norm and norm in seen_text:
            possible_duplicates.append([seen_text[norm], path])
        if norm:
            seen_text[norm] = path
        hit = topics_by_q[path]
        if hit:
            groups[hit[0]].append(path)
        peers = Counter(p for k in byPage[path] for p in reverse[k] if p != path)
        similar = []
        for p, n in sorted(peers.items(), key=lambda pair: (-pair[1], pair[0])):
            if n < 2:
                break
            other = allLabels[p]
            if not other or topic == other or any(s[1] == other for s in similar):
                continue
            if not (set(hit) & set(topics_by_q[p])):
                continue
            similar.append([p, other, n])
            if len(similar) == 2:
                break
        if similar:
            ask[path] = similar

    # The link labels describe the subject, not text from the question.
    def pick(rows, limit=3):
        ok = []
        seen = set()
        for p, tag, *rest in rows:
            if tag and tag not in seen:
                ok.append([p, tag, *rest])
                seen.add(tag)
                if len(ok) == limit:
                    break
        return ok

    table = {}
    selected = load("content/library/questions.json")
    for g in guests:
        slug = g["slug"]
        rel = guestQuestions[slug]
        promoted = {
            "/ask/2026-10-20/career-restart": 0,
            "/ask/2026-11-16/ai-education": 1,
            "/ask/2026-12-10/compound-interest": 2,
            "/ask/2026-10-09/choose-coding-agent": 3,
        }
        rel.sort(key=lambda r: (promoted.get(r[0], 4), r[4] is None, not r[2], r[0]))
        first_by_episode = {}
        for r in rel:
            if r[2]:
                first_by_episode.setdefault(r[1], r[0])
        rel.sort(
            key=lambda r: (promoted.get(r[0], 4), r[0] != first_by_episode.get(r[1]))
        )
        panels = []
        seen = set()
        # Label counts by question, never by mentions, views or citations.
        for p, k, tag, t, c, alt in rel:
            if p in seen or not tag:
                continue
            if any(x["key"] == k and x["tag"] == tag for x in panels):
                continue
            if any(
                x["key"] == k and x.get("at") == (c["seconds"] if c else None)
                for x in panels
            ):
                continue
            if len(panels) >= 3:
                break
            data = {"q": p, "key": k, "tag": tag}
            if c:
                data.update(at=c["seconds"])
            if alt:
                data["edition"] = True
            panels.append(data)
            seen.add(p)
        if not panels and rel:
            p, k, tag, t, c, alt = rel[0]
            panels = [{"q": p, "key": k, "tag": "", "edition": alt}]
        count = len(set(r[0] for r in rel))
        if panels:
            table[slug] = {"refs": panels, "count": count}
    wallData = {}
    terms = Counter()
    for item in wall:
        post = posts.get(str(item["id"]))
        if not post:
            continue
        s = item["s"]
        sample = item["n"] + "\n" + post
        tech = list(dict.fromkeys(matches[v.lower()] for v in tool_re.findall(sample)))
        # The wall presents dates and reports, not endorsements or inferred expertise.
        bodytopics = topics(item["n"] + " " + post[:180])
        key = next(
            (
                t
                for t in bodytopics
                if t
                not in (
                    "career",
                    "build",
                    "life",
                    "startup",
                    "data",
                    "code",
                    "learning",
                )
            ),
            None,
        )
        entry = {}
        flags = []
        for subject, pattern in signals.items():
            m = re.search(pattern, post)
            if m:
                flags.append([subject, m[0]])
        if flags:
            entry["signals"] = flags[:3]
        if tech:
            entry["terms"] = tech[:5]
            terms.update(tech[:5])
        if key:
            entry["focus"] = key
        refs = pick(postQuestions.get(s, []))
        if refs:
            entry["refs"] = refs
        if entry:
            wallData[str(item["id"])] = entry
    cited_keys = all_cited
    # Metadata on a preceding/following source within one answer; short title
    # and access only. No raw questions or answer text are exported.
    sources = {}
    for key, post in wallmap.items():
        if key in all_cited and post.get("u") == "452cd000":
            sources[key] = {"type": "project", "date": post["d"]}
    for key in sorted(cited_keys):
        if key not in episodes:
            continue
        e = episodes[key]
        vals = {
            "slug": keys[key][0],
            "name": "、".join(names[a] for a in keys[key][:4]),
            "title": clean(e["title"]),
        }
        if e.get("videoId"):
            vals["video"] = e["videoId"]
        if e.get("publishedAt"):
            vals["date"] = e["publishedAt"][:10]
        if anchors[key]:
            vals["chapters"] = {str(t): v for t, v in sorted(anchors[key].items())}
        sources[key] = vals
    for key, target in aliases.items():
        if target in sources:
            sources[key] = {"alias": target}
    for o, k, t, d, url, author, access in ex(
        "SELECT id, kind, title, day, url, author,access FROM material WHERE kind IN ('community-posts','guest-appearances','blog-posts','book-chapters','course-lessons','course-pages','videos') ORDER BY kind"
    ):
        key = source_key(url)
        if not key or key not in all_cited or key in sources or key in wallmap:
            continue
        if k == "videos" and access == "unspecified":
            continue
        if k == "community-posts" and (author != "Yuzheng Sun" or key.count("/") < 3):
            continue
        record = {"type": k}
        if d and re.fullmatch(r"\d{4}-\d{2}-\d{2}", d):
            record["date"] = d
        if access == "members-only":
            record["member"] = True
        if k == "community-posts" and access == "public":
            record["first"] = True
        sources[key] = record
    module(
        "sources",
        "sourceIndex",
        sources,
        "export type Entry = {slug?:string; name?:string; title?:string; video?:string; chapters?:Record<string,[string,string]>; alias?:string; type?:string; date?:string; member?:boolean; first?:boolean};",
    )
    module(
        "revisions",
        "revisions",
        {
            r["path"]: r["updated"]
            for r in questions
            if r["path"] in ask or r["path"] in selected
        },
        "type Entry = string;",
    )
    module("names", "guestNames", names, "type Entry = string;")
    module(
        "guests",
        "guestIndex",
        table,
        "type Entry = {count:number; refs:{q:string;key:string;tag:string;at?:number;edition?:boolean}[]};",
    )
    module(
        "neighbors", "peersByQuestion", ask, "type Entry = [string,string,number][];"
    )
    module(
        "projects",
        "projectIndex",
        wallData,
        "type Entry = {terms?:string[]; signals?:[string,string][]; focus?:string; refs?:[string,string][]};",
    )
    module(
        "prompts",
        "prompts",
        {path: text for path, text in selected.items() if path in byPage},
        "type Entry = string;",
    )
    module("labels", "subjects", labels, "type Entry = string;")
    module(
        "decisions",
        "decisions",
        {k: fields for k, *fields in classify},
        "type Entry = [string, string, string, string, string];",
    )
    histories = load("content/library/series.json")
    part_ids = [i for _, _, steps in histories for i, _ in steps]
    if len(set(part_ids)) != len(part_ids) or len(
        {name for name, _, _ in histories}
    ) != len(histories):
        raise ValueError("Duplicate project series or post")
    if not all(str(i) in posts for i in part_ids):
        raise ValueError("Review withdrawn or moved projects before compiling")
    module(
        "history",
        "histories",
        {k: [tags, rows] for k, tags, rows in histories},
        "type Entry = [string[],[number,string][]];",
    )
    store(cache / "signal-terms.json", signals)
    store(
        cache / "matching.json",
        {
            "groups": groups,
            "duplicates": possible_duplicates,
            "tools": terms,
            "missing": [g["slug"] for g in guests if g["slug"] not in table],
            "guestLinks": table,
            "postLinks": wallData,
            "citationsByPage": {k: sorted(v) for k, v in byPage.items()},
        },
    )
    print(
        "guests w/questions",
        sum(bool(x["refs"]) for x in table.values()),
        "of",
        len(guests),
    )
    print(
        "qas",
        sum(map(len, groups.values())),
        "question collisions",
        len(possible_duplicates),
        "tools",
        len(terms),
    )


if __name__ == "__main__":
    main(*(Path(x).resolve() for x in sys.argv[1:]))

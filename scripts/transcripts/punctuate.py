#!/usr/bin/env python3
"""Make the reading copy of a programme's transcript: punctuation, Simplified script, nothing else.

Open Context keeps each transcript as caption cues without punctuation. A local model reads a stretch
of cues and is asked, at every cue boundary, only which mark belongs there. It never writes text: the
words are fed to it from the cues, so the reading copy cannot say anything the captions do not.
`verify()` proves it for every file by comparing the letters on both sides.

  uv run --no-project --offline --with mlx-lm --with opencc-python-reimplemented \
    python scripts/transcripts/punctuate.py --context ../context --out content/transcripts [--only ID ...]

Files already made from the same source are left alone, so a run can stop and resume. One process at a time.
"""
import argparse, hashlib, json, re, time
from pathlib import Path

MODEL = "mlx-community/Qwen3-4B-Instruct-2507-4bit"
CHUNK, AHEAD = 56, 8
HAN = r"\u3400-\u9fff"
END = "。？！?!."
MARKS = "，。？！、：；,.?!:;…"
NARROW = dict(zip("，。？！", ",.?!"))
RECIPE = "2"  # A change to how marks are made remakes every file.
ASK = ("下面是一段访谈的字幕，每行一条，没有标点。请补上标点，还原成通顺的文字。"
       "不改字，不删字，不加字。一句话说完用句号，提问用问号，没说完用逗号，中间断开的词直接连起来。\n\n")


def pieces(text):
    """A cue, split where the caption left a gap between Chinese words. Spaces inside English stay."""
    text = re.sub(r"\s+", " ", text).strip()
    return [p for p in re.split(rf"(?<=[{HAN}])\s|\s(?=[{HAN}])", text) if p]


def letters(text):
    return re.sub(r"[\W_]+", "", text)


BOTH = re.compile(rf"^(.*[{HAN}，。？！：；、“”‘’（）《》…—])\s+([^{HAN}]+)$", re.S)


def two_languages(data):
    """Captions that carry the Chinese and the English of every line, one after the other."""
    return sum(bool(BOTH.match(u["text"])) for u in data["units"]) > 0.8 * len(data["units"])


def only_commas(data):
    """Captions with a comma after nearly every phrase and hardly a full stop: the commas say nothing."""
    text = " ".join(unit["text"] for unit in data["units"])
    commas, stops = len(re.findall("[,，]", text)), len(re.findall(r"[。？！?!]|\.(?=\s|$)", text))
    return commas > 0.04 * len(letters(text)) and stops < commas / 5


def load_units(data, convert, side=None):
    rows, bare = [], only_commas(data)
    for unit in data["units"]:
        text = unit["text"]
        if side:
            both = BOTH.match(text)
            text = both[1 if side == "zh" else 2] if both else text
        text = convert(text)
        # Those commas come off, and each place where one stood is judged like any other pause.
        parts = [q for p in re.split(r"[,，](?!\d)", text) for q in pieces(p)] if bare else pieces(text)
        for part in parts:
            rows.append([part, unit["start_seconds"], unit["speaker_name"] if unit["speaker_id"] != "unknown" else ""])
    return rows


class Marker:
    def __init__(self):
        import mlx.core as mx
        from mlx_lm import load
        self.mx = mx
        self.model, self.tok = load(MODEL)
        one = lambda s: self.tok.encode(s, add_special_tokens=False)
        self.zh = {m: one(m)[0] for m in "，。？！"}
        self.en = {m: one(m)[0] for m in ",.?!"}
        self.encode = one

    def run(self, rows):
        """Score every boundary. Each stretch goes through once: the captions as they are, then the same
        words with a first guess at the marks, read off at the end of every cue."""
        mx, scores, guesses = self.mx, [], first_guess(rows)
        for a in range(0, len(rows), CHUNK):
            part, seen = rows[a:a + CHUNK], rows[a:a + CHUNK + AHEAD]
            ids = self.encode(self.tok.apply_chat_template(
                [{"role": "user", "content": ASK + "\n".join(r[0] for r in seen)}],
                tokenize=False, add_generation_prompt=True))
            ends, tables, before = [], [], ""
            for i, row in enumerate(part):
                nxt = rows[a + i + 1] if a + i + 1 < len(rows) else None
                latin = is_latin(row, nxt)
                ids += self.encode(before + row[0])
                ends.append(len(ids) - 1)
                follow = self.encode((" " if latin else "") + nxt[0])[0] if nxt else 0
                tables.append([*(self.en if latin else self.zh).values(), follow])
                guess = guesses[a + i]
                before = guess + gap(row[0], guess, nxt[0] if nxt else "")
            hidden = self.model.model(mx.array([ids]))[0, mx.array(ends)]
            logits = self.model.model.embed_tokens.as_linear(hidden)
            got = mx.take_along_axis(logits, mx.array(tables), axis=1).tolist()
            scores += [[round(v, 2) for v in line] for line in got]
        return scores


def is_latin(row, nxt):
    return bool(re.search(r"[A-Za-z0-9'%]$", row[0])) and (nxt is None or bool(re.match(r"[A-Za-z0-9'\"$]", nxt[0])))


OPENERS = re.compile(r"^(?:然后|但是|但|所以|因为|而且|那|其实|我觉得|第[一二三四五]|比如|首先|另外|如果|就是说|包括|当时|后来|对|我们|你|So\b|And\b|But\b)")
ASKING = re.compile(r"(?:吗|对吧|是吧|什么|怎么样)$")
# A cue that opens with one of these, or closes with one of those, runs on into its neighbour.
TAIL = re.compile(r"^(?:的|了|吧|吗|呢|嘛|啊|呀|着|过|得|地)(?!确|是|话)")
HANGING = re.compile(r"(?:[和跟把被在从向让给对比将与及或]|一个|这个|那个|一种|这种|非常|特别|很|不|就是说|叫做|叫|一定要|一定"
                     r"|的是|这些|那些|每个|某个|没有|可以|能够|应该|需要)$")
# Half a sentence: a comma may follow, a full stop may not.
HALF = re.compile(r"(?:的时候|的话|过程中|之后|以后|之前|来说|来讲|的一些|可能是|也就是|这样一个|这样的一个|觉得|认为|以及|不是说|因为|所以|但是|然后|如果|比如说?)$")


SCRIPTS = 10


def is_han(char):
    return bool(re.match(rf"[{HAN}]", char))


def length(row):
    """Words said, in Chinese characters; three English letters count as one."""
    return len(row[0]) if re.search(rf"[{HAN}]", row[0]) else len(row[0]) / 3


def ends_turn(row, nxt):
    return nxt is None or bool(row[2] and nxt[2] and row[2] != nxt[2])


def first_guess(rows):
    """Plausible marks to read the captions with. Shown a comma after every cue, the model answers with commas."""
    marks, run = [], 0
    for i, row in enumerate(rows):
        nxt = rows[i + 1] if i + 1 < len(rows) else None
        run += length(row)
        if row[0][-1] in MARKS:
            mark = ""
        elif ends_turn(row, nxt):
            mark = "？" if re.search(r"[吗呢]$", row[0]) else "。"
        elif ASKING.search(row[0]):
            mark = "？"
        else:
            mark = "。" if (run >= 18 and OPENERS.match(nxt[0])) or run >= 40 else "，"
        if (mark or row[0][-1]) in END:
            run = 0
        marks.append(NARROW[mark] if mark and is_latin(row, nxt) else mark)
    return marks


def choose(scores, row, nxt, run):
    """The best mark. The weights were set on three programmes whose captions carry human punctuation
    (MWt3Zo1oC70, BeX7DdSRihM, 432bDTinv3A). A long sentence ends sooner; a change of speaker always ends one."""
    if row[0][-1] in MARKS:
        return ""
    comma, stop, ask, wow, none = scores
    stop += 5 + min(12.0, max(0, run - 20) * 0.1)
    ask += 5.6
    none += 10
    if nxt and TAIL.match(nxt[0]):
        none += 15
    if nxt and row[1] == nxt[1] and is_han(row[0][-1]) != is_han(nxt[0][0]):
        none += SCRIPTS  # Captions put a space between Chinese and English; that alone is no pause.
    if HANGING.search(row[0]):
        none += 12
        stop -= 12
    elif HALF.search(row[0]):
        stop -= 8
    names = ",.?!" if is_latin(row, nxt) else "，。？！"
    if ends_turn(row, nxt):
        options = [stop, ask, wow]
        return names[1:][options.index(max(options))]
    options = [comma, stop, ask, wow, none]
    return [*names, ""][options.index(max(options))]


def decide(scores, rows):
    """Marks for a whole programme, sentence by sentence."""
    marks, run = [], 0
    for i, row in enumerate(rows):
        run += length(row)
        mark = choose(scores[i], row, rows[i + 1] if i + 1 < len(rows) else None, run)
        run = 0 if (mark or row[0][-1]) in END else run
        marks.append(mark)
    return marks


def gap(left, mark, right):
    if not right:
        return ""
    if mark:
        return " " if mark in ",.?!" else ""
    if left[-1] in ",.?!:;":
        return " "
    return " " if re.search(r"[A-Za-z0-9'%]$", left) and re.match(r"[A-Za-z0-9'\"$]", right) else ""


def verify(source_rows, lines):
    want = letters("".join(r[0] for r in source_rows))
    got = letters("".join(line["t"] for line in lines))
    if want != got:
        raise SystemExit("the reading copy does not match its captions")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--context", type=Path, required=True)
    ap.add_argument("--out", type=Path, required=True)
    ap.add_argument("--only", nargs="*")
    ap.add_argument("--scores", type=Path, help="keep the model's scores here, to retune choose() without the model")
    ap.add_argument("--retune", action="store_true", help="decide the marks again from the kept scores")
    args = ap.parse_args()
    from opencc import OpenCC
    convert = OpenCC("t2s").convert
    catalog = json.loads((args.context / "catalog/guests.json").read_text())
    ids = args.only or [s["source_id"] for s in sorted(catalog["sources"], key=lambda s: -(s.get("view_count") or 0))]
    args.out.mkdir(parents=True, exist_ok=True)
    marker, begun, done = None, time.time(), 0
    jobs = []
    for sid in ids:
        path = args.context / "corpus/dialogues" / f"{sid}.json"
        if path.exists():
            data = json.loads(path.read_text())
            # A conversation captioned in both languages becomes two reading copies.
            sides = [("zh", ""), ("en", ".en")] if two_languages(data) else [(None, "")]
            jobs += [(sid + suffix, path, data, side) for side, suffix in sides]
    for sid, path, data, side in jobs:
        digest = hashlib.sha256(path.read_bytes() + (side or "").encode() + RECIPE.encode()).hexdigest()
        target = args.out / f"{sid}.json"
        if not args.retune and target.exists() and json.loads(target.read_text())["source_sha256"] == digest:
            continue
        rows = load_units(data, convert, side)
        kept = args.scores and args.scores / f"{sid}.json"
        if kept and kept.exists():
            scores = json.loads(kept.read_text())
        else:
            marker = marker or Marker()
            scores = marker.run(rows)
            if kept:
                args.scores.mkdir(parents=True, exist_ok=True)
                kept.write_text(json.dumps(scores))
        marks = decide(scores, rows)
        lines = []
        for i, (row, mark) in enumerate(zip(rows, marks)):
            nxt = rows[i + 1][0] if i + 1 < len(rows) else ""
            lines.append({"s": round(row[1], 1), "w": row[2], "t": row[0] + mark + gap(row[0], mark, nxt)})
        verify(rows, lines)
        out = {"id": sid, "source_sha256": digest, "language": side or data["language"],
               "transcript_quality": data["transcript_quality"],
               "lines": [[l["s"], l["w"], l["t"]] for l in lines]}
        target.write_text(json.dumps(out, ensure_ascii=False, separators=(",", ":")).replace("],[", "],\n[") + "\n")
        done += len(rows)
        print(f"{sid} {len(rows)} lines, {done / (time.time() - begun):.0f}/s", flush=True)


if __name__ == "__main__":
    main()

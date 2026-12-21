/**
 * Offline markup QA: pnpm exec tsx scripts/library/render-qa.ts ../depth
 * Input is snapshot.py's public, flattened text. Never publish this rendering.
 * The original section headings, follow-up question boundaries, topic labels,
 * publication timestamps and source metadata aren't available in the snapshot.
 */
import assert from "node:assert/strict";
import {
  existsSync,
  mkdirSync,
  readFileSync,
  realpathSync,
  renameSync,
  writeFileSync,
} from "node:fs";
import { join, sep } from "node:path";
import { fileURLToPath } from "node:url";
import {
  renderDaySitemap,
  chineseDate,
  indexable,
  renderQuestionPage,
  wwwPagePath,
  type PublicAnswer,
  type PublicCard,
  type PublicDetail,
  type PublicSource,
} from "../../shared/ask-public-page.js";
import { sourceReading } from "../../shared/ask-reading.js";
import {
  collectionPath,
  collections,
} from "../../shared/library/project-details.js";
import {
  visibleProject,
  isWallPagesFile,
  WALL_BLOB_ORIGIN,
  WALL_PAGES_PATH,
} from "../../shared/project-wall.js";
import { WALL_HUBS } from "../../shared/wall-hubs.js";
import {
  hubPath,
  PER_PAGE,
  projectPath,
  renderHubPage,
  renderMakerPage,
  renderProjectPage,
  renderSitemap,
  renderYearPage,
} from "../../shared/wall-pages.js";

const repo = realpathSync(fileURLToPath(new URL("../../", import.meta.url)));
assert(process.argv[2], "Pass the snapshot directory outside the repository");
const cache = realpathSync(process.argv[2]);
assert(
  cache !== repo && !cache.startsWith(repo + sep),
  "Cache must be outside the repository"
);
process.umask(0o077);

// Keep ?page=N in the directory name, just as it occurs in the canonical URL.
const routes = new Set<string>();
function save(route: string, content: string | null) {
  assert(
    content &&
      /^\/(ask|wall)(\/[\w-]+)+(\?page=\d+)?$|^\/wall\/sitemap\.xml$/.test(
        route
      ),
    route
  );
  assert(!routes.has(route), route);
  routes.add(route);
  let dir = cache;
  const xml = route === "/wall/sitemap.xml";
  for (const part of [
    "dynamic",
    ...(xml ? ["wall"] : route.slice(1).split("/")),
  ]) {
    dir = join(dir, part);
    if (!existsSync(dir)) mkdirSync(dir);
    assert.equal(realpathSync(dir), dir, "Symlink in output path");
  }
  const file = join(dir, xml ? "sitemap.xml" : "index.html");
  const temp = file + "." + process.pid + ".tmp";
  writeFileSync(temp, content, { flag: "wx" });
  renameSync(temp, file);
}

type Question = {
  path: string;
  index: boolean;
  updated: string;
  question: string;
  summary: string;
  body: string;
  sources: { id: string; label: string; url: string }[];
};

// BeautifulSoup flattened rendered footnotes to a word joiner, then 1 , 2.
// Rebuild inline citations without treating arbitrary numbers as references.
function citations(text: string) {
  return text.replace(
    /\u2060 (\d{1,2}(?: , \d{1,2})*)| 出处 (\d{1,2}(?: \d{1,2})*)(?= |$)/g,
    (_, inline, loose) =>
      (inline || loose).replace(/\d+/g, "[S$&]").replace(/[ ,]/g, "")
  );
}

// The renderer suppresses duplicate recommendations. Recover related URLs
// only where a snapshot card can be identified unambiguously.
const byDay = new Map<string, PublicCard[]>();
function card(row: Question): PublicCard {
  const day = row.path.split("/")[2];
  return {
    question: row.question,
    summary: row.summary,
    public_id: "",
    revision: 1,
    topic_key: "",
    topic_label: "",
    published_at: day,
    asked_at: day,
    updated_at: row.updated,
    share_url: "https://ask.lizheng.ai/s/" + row.path.slice(5),
  };
}
function related(row: Question) {
  const block = row.body.split("别人还问了").at(1) ?? "";
  return Array.from(block.matchAll(/(20\d\d年\d+月\d+日)提问 /g)).flatMap(
    match => {
      const rest = block.slice(match.index! + match[0].length);
      const candidates = (byDay.get(match[1]) ?? []).filter(c =>
        rest.startsWith(c.question + " ")
      );
      if (candidates.length === 1) return candidates;
      const exact = candidates.filter(c =>
        rest.startsWith(c.question + " " + c.summary.slice(0, 64))
      );
      return exact.length === 1 ? exact : [];
    }
  );
}

async function renderAsk(row: Question) {
  assert(/^\/ask\/\d{4}-\d{2}-\d{2}\/[a-z0-9-]+$/.test(row.path), row.path);
  const turns = row.body.split(/ 追问 (?=20\d\d年\d+月\d+日 )/);
  const groups: PublicSource[][] = turns.map(() => []);
  for (const { id, label, url } of row.sources) {
    const m = /^(?:t(\d+)-)?source-(\d{1,2})$/.exec(id);
    assert(m, row.path);
    groups[Number(m[1] ?? 1) - 1].push({ id: "S" + m[2], title: label, url });
  }
  function answer(i: number): PublicAnswer {
    const sources = groups[i];
    const first = sources[0];
    // Remove the source list, reading links and calls to action already rendered by the template.
    const end = turns[i].indexOf(
      ` 出处 ${first.id.slice(1)} ${first.title} ↗`
    );
    assert(end > 0, row.path);
    let body = turns[i].slice(0, end);
    if (i === 0) {
      assert(body.startsWith(row.summary), row.path);
      body = body
        .slice(row.summary.length)
        .replace(/^ 回答由 AI .*?请回到出处核对。 /, "");
    } else {
      body = body.replace(/^20\d\d年\d+月\d+日 /, "");
    }
    return {
      status: "answered",
      sources,
      summary: i === 0 ? citations(row.summary) : "",
      sections: [
        { heading: "", kind: "", body: citations(body), source_ids: [] },
      ],
      limitations: "",
      followups: [],
    };
  }
  const detail: PublicDetail = { ...card(row), answer: answer(0) };
  assert.equal(wwwPagePath(detail), row.path);
  assert(indexable(detail), row.path);
  const followUps = turns.slice(1).map((turn, i) => ({
    question: "",
    created_at: turn
      .split(" ")[0]
      .replace(/[年月]/g, "-")
      .replace("日", ""),
    answer: answer(i + 1),
  }));
  const html = renderQuestionPage(detail, {
    indexable: row.index,
    related: related(row),
    similar: 0,
    followUps,
    sourceLinks: await sourceReading(groups.flat()),
  });
  const rendered = [...html.matchAll(/<li class="source" id="([^"]+)"/g)].map(
    m => m[1]
  );
  assert.deepEqual(
    rendered,
    row.sources.map(s => s.id),
    row.path
  );
  save(row.path, html);
}

const wall: unknown = JSON.parse(
  readFileSync(join(cache, "wall.json"), "utf8")
);
assert(isWallPagesFile(wall) && wall.pages.length);
wall.pages = wall.pages.filter(visibleProject);
const questions: Question[] = JSON.parse(
  readFileSync(join(cache, "questions.json"), "utf8")
);
const publicRows = questions.filter(q => q.index);
assert(publicRows.length);
for (const row of publicRows) {
  const c = card(row);
  const day = chineseDate(c.published_at);
  const group = byDay.get(day) ?? [];
  group.push(c);
  byDay.set(day, group);
}

// sourceReading normally fetches this file for project links. Serve the fixture only.
const groups = new Map<string, PublicCard[]>();
const exclusions = JSON.parse(
  readFileSync(join(cache, "exceptions.json"), "utf8")
);
for (const row of publicRows) {
  const key = row.path.slice(5, 15);
  const batch = groups.get(key) ?? [];
  batch.push(card(row));
  groups.set(key, batch);
}
// Recreate listable-but-noindex rows as revision-only fixtures. The noindex
// bodies are intentionally not stored or re-rendered.
for (const [route, updated_at] of Object.entries(
  exclusions as Record<string, string>
)) {
  const key = route.slice(5, 15);
  const batch = groups.get(key) ?? [];
  batch.push({
    ...card(publicRows[0]),
    question: "excluded",
    published_at: key,
    updated_at,
    share_url: "https://ask.lizheng.ai/s/" + route.slice(5),
  });
  groups.set(key, batch);
}
const mapped = [...groups].map(([day, cards]) =>
  renderDaySitemap({ day, cards }, false, exclusions)
);
const urls = mapped.flatMap(xml =>
  [...xml.matchAll(/<loc>https:\/\/www\.lizheng\.ai([^<]+)<\/loc>/g)].map(
    m => m[1]
  )
);
assert.deepEqual(urls.sort(), publicRows.map(row => row.path).sort());
writeFileSync(join(cache, "mapped-asks.json"), JSON.stringify(urls));
const previousFetch = globalThis.fetch;
let unexpectedFetch = false;
globalThis.fetch = async url => {
  if (String(url) === `${WALL_BLOB_ORIGIN}/${WALL_PAGES_PATH}`)
    return Response.json(wall);
  unexpectedFetch = true;
  throw new Error("Network disabled");
};
try {
  for (const row of publicRows) await renderAsk(row);
  assert(!unexpectedFetch, "Unexpected fetch");
} finally {
  globalThis.fetch = previousFetch;
}

for (const page of wall.pages)
  save(projectPath(page), renderProjectPage(wall, page));
const makers = collections(wall);
if (makers.size) save("/wall/makers", renderMakerPage(wall));
for (const key of makers.keys())
  save(collectionPath(key), renderMakerPage(wall, key));
function paginate(path: string, count: number, render: (n: number) => string) {
  for (let n = 1; n <= Math.ceil(count / PER_PAGE); n++) {
    save(n === 1 ? path : `${path}?page=${n}`, render(n));
  }
}
for (const hub of WALL_HUBS) {
  paginate(
    hubPath(hub),
    wall.pages.filter(p => p.h.includes(hub.key)).length,
    n => renderHubPage(wall, hub, n)
  );
}
for (const year of new Set(wall.pages.map(p => p.d.slice(0, 4)))) {
  paginate(
    "/wall/" + year,
    wall.pages.filter(p => p.d.startsWith(year)).length,
    n => renderYearPage(wall, year, n)
  );
}
save("/wall/sitemap.xml", renderSitemap(wall));
console.log({
  questions: publicRows.length,
  projects: wall.pages.length,
  makers: makers.size,
  files: routes.size,
});

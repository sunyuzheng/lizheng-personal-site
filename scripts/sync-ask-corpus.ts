// Reads how much material 问问立正 answers from (the answer service's own counts) and writes it
// into shared/ask-corpus.generated.ts, so the pages built next say the current figures.
// Runs at the start of `pnpm build`, after the member count. It never fails the build: when the
// service cannot be read or a count looks wrong, the committed figures stay.
import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { ASK_CORPUS, askCorpusFigures, type AskCorpus } from "../shared/ask-corpus";

const SOURCE = "https://ask.lizheng.ai/api/meta";
const TARGET = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "../shared/ask-corpus.generated.ts"
);
const TIMEOUT_MS = 8000;

/** The service's name for each count the pages show. */
const KEYS: Record<keyof AskCorpus, string> = {
  zi: "corpus_zi",
  talks: "yuzheng_solo_transcripts",
  conversations: "guest_sources",
  articles: "yuzheng_articles",
  firstYear: "corpus_first_year",
};

/**
 * The counts to use, or why not. Material may be added or withdrawn, so a count may go down;
 * one that halves or doubles in a single step is taken for a fault in the reading.
 */
export function acceptCorpus(
  current: AskCorpus,
  data: unknown
): { corpus: AskCorpus } | { reason: string } {
  const counts = ((data ?? {}) as { counts?: Record<string, unknown> }).counts ?? {};
  const corpus = { ...current };
  for (const key of Object.keys(KEYS) as (keyof AskCorpus)[]) {
    const value = counts[KEYS[key]];
    if (typeof value !== "number" || !Number.isInteger(value) || value <= 0)
      return { reason: `no ${KEYS[key]} in the service's counts` };
    if (key === "firstYear") {
      if (value < 2000 || value > current.firstYear)
        return { reason: `${KEYS[key]} is ${value}, the committed year is ${current.firstYear}` };
    } else if (value < current[key] / 2 || value > current[key] * 2) {
      return { reason: `${KEYS[key]} is ${value}, far from the committed ${current[key]}` };
    }
    corpus[key] = value;
  }
  return { corpus };
}

/**
 * Whether this build may rewrite the committed counts: the same rule as the member count
 * (scripts/sync-community-count.ts). A Vercel deploy always takes today's counts; any other CI
 * run never touches the file; on a developer's machine it changes only when a figure the pages
 * show changes, so an ordinary build leaves the working tree clean.
 */
export function mayRewriteCorpus(
  env: Readonly<Record<string, string | undefined>>,
  current: AskCorpus,
  next: AskCorpus
): boolean {
  if (env.VERCEL) return true;
  if (env.CI) return false;
  return JSON.stringify(askCorpusFigures(current)) !== JSON.stringify(askCorpusFigures(next));
}

const say = (corpus: AskCorpus) => {
  const f = askCorpusFigures(corpus).zh;
  return `${f.zi}、${f.spoken}视频和对谈、${f.articles}文章`;
};

async function main() {
  let data: unknown;
  try {
    const response = await fetch(SOURCE, { signal: AbortSignal.timeout(TIMEOUT_MS) });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    data = await response.json();
  } catch (error) {
    console.log(`   问问立正的材料：读不到问答服务（${String(error)}），沿用 ${say(ASK_CORPUS)}`);
    return;
  }

  const result = acceptCorpus(ASK_CORPUS, data);
  if ("reason" in result) {
    console.log(`   问问立正的材料：沿用 ${say(ASK_CORPUS)}（${result.reason}）`);
    return;
  }
  if (!mayRewriteCorpus(process.env, ASK_CORPUS, result.corpus)) {
    console.log(`   问问立正的材料：${say(result.corpus)}（这次构建不改文件）`);
    return;
  }

  const names: Record<keyof AskCorpus, string> = {
    zi: "ASK_CORPUS_ZI",
    talks: "ASK_CORPUS_TALKS",
    conversations: "ASK_CORPUS_CONVERSATIONS",
    articles: "ASK_CORPUS_ARTICLES",
    firstYear: "ASK_CORPUS_FIRST_YEAR",
  };
  const source = await readFile(TARGET, "utf8");
  let next = source;
  for (const key of Object.keys(names) as (keyof AskCorpus)[])
    next = next.replace(
      new RegExp(`${names[key]} = \\d+;`),
      `${names[key]} = ${result.corpus[key]};`
    );
  // The date in Pacific time, where the dates in this project are kept.
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Los_Angeles" }).format(new Date());
  if (next !== source) {
    next = next.replace(/ASK_CORPUS_AS_OF = "[^"]*";/, `ASK_CORPUS_AS_OF = "${today}";`);
    await writeFile(TARGET, next);
  }
  console.log(`   问问立正的材料：${say(result.corpus)}`);
}

// Only when run directly; tests import acceptCorpus.
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  await main();
}

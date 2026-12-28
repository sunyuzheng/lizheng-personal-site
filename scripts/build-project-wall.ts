/**
 * Builds the project wall's data (docs/project-wall.md): the project posts of
 * Superlinear Academy's Share Your Projects space, each with the picture that
 * shows it best, for www.lizheng.ai/wall.
 *
 *   pnpm community:wall                 # posts → pictures → files, written locally
 *   pnpm community:wall --upload        # … then publish them to Vercel Blob
 *   pnpm community:wall --full          # read every post now (otherwise once a week)
 *
 * It runs every day after the community map, in the same workflow
 * (.github/workflows/community-city.yml). A normal day costs one Admin API
 * request; the weekly full read about ten. A post is only looked at again when
 * its pictures change: the published file remembers the choice, so a day's work
 * is the handful of new posts.
 *
 * Reads CIRCLE_ADMIN_API and, for --upload, BLOB_READ_WRITE_TOKEN from the
 * environment, .env or .env.local. Hand-made corrections live in
 * content/wall/overrides.json: posts to leave off, a picture to use instead of
 * the chosen one, pictures to keep out of the opening or out of the tall rows.
 */
import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";
import {
  isWallFile,
  WALL_BLOB_DIR,
  WALL_BLOB_ORIGIN,
  WALL_JSON_PATH,
  WALL_PAGES_PATH,
  type WallFile,
  type WallItem,
  type WallPage,
  type WallPagesFile,
} from "../shared/project-wall";
import { hubsOf } from "../shared/wall-hubs";
import { STARS, STARS_READ, WALL_TOPS } from "../shared/wall-picks";
import {
  publishFile,
  publishJson,
  readPublished,
  removeOthers,
} from "./community/blob";
import { candidates, choose, fingerprint, unread } from "./wall/pictures";
import { loadPosts, type WallPost } from "./wall/posts";

const args = new Map(
  process.argv.slice(2).map(arg => {
    const [key, value = "true"] = arg.replace(/^--/, "").split("=");
    return [key, value] as const;
  })
);
const cacheDir = path.resolve(
  args.get("cache-dir") ?? "tmp/community-graph/wall"
);
const outDir = path.resolve(
  args.get("out-dir") ?? "client/public/community/wall"
);
// Enough to fill the opening rows twice over; past the best seventy or so the pictures get plainer.
const HERO_PICTURES = 72;

interface Overrides {
  hide: number[];
  pick: Record<string, number>;
  noHero: number[];
  noFeature: number[];
}

function readOverrides(): Overrides {
  const file = path.resolve("content/wall/overrides.json");
  const empty: Overrides = { hide: [], pick: {}, noHero: [], noFeature: [] };
  if (!fs.existsSync(file)) return empty;
  return {
    ...empty,
    ...(JSON.parse(fs.readFileSync(file, "utf8")) as Partial<Overrides>),
  };
}

function readLocal(): WallFile | null {
  const file = path.join(outDir, "wall.json");
  if (!fs.existsSync(file)) return null;
  const json: unknown = JSON.parse(fs.readFileSync(file, "utf8"));
  return isWallFile(json) ? json : null;
}

async function pool<T>(
  items: T[],
  size: number,
  work: (item: T) => Promise<void>
) {
  let next = 0;
  await Promise.all(
    Array.from({ length: size }, async () => {
      while (next < items.length) await work(items[next++]);
    })
  );
}

/**
 * Which pictures get more room: the best-looking ones of each month, so tall rows turn up all
 * the way down the wall and a new post is compared with its neighbours, not with two years.
 */
function giveRoom(items: WallItem[], overrides: Overrides) {
  const months = new Map<string, WallItem[]>();
  for (const item of items) {
    item.f = 0;
    const month = item.d.slice(0, 7);
    months.set(month, [...(months.get(month) ?? []), item]);
  }
  const plain = new Set(overrides.noFeature);
  for (const group of months.values()) {
    const ranked = [...group].sort((a, b) => b.sc - a.sc || b.c - a.c);
    const n = ranked.length;
    const top = n >= 12 ? Math.max(1, Math.round(n * 0.035)) : 0;
    const mid = n >= 6 ? Math.round(n * 0.13) : n >= 3 ? 1 : 0;
    ranked.forEach((item, rank) => {
      if (plain.has(item.id)) return;
      if (rank < top && item.ar >= 1.3 && item.ar <= 2.3 && item.q === 2)
        item.f = 2;
      else if (rank < top + mid && item.ar >= 0.95 && item.q >= 1) item.f = 1;
    });
  }
}

/** The pictures behind the opening words: the best-looking wide ones, one per member. */
function pickHero(
  items: WallItem[],
  posts: Map<number, WallPost>,
  overrides: Overrides
) {
  const out = new Set(overrides.noHero);
  const seen = new Set<number>();
  const order = items
    .map((item, index) => ({ item, index }))
    .filter(({ item }) => item.h === 1 && !out.has(item.id))
    .sort((a, b) => b.item.sc - a.item.sc || b.item.id - a.item.id);
  const hero: number[] = [];
  for (const { item, index } of order) {
    const author = posts.get(item.id)?.authorId ?? 0;
    if (author && seen.has(author)) continue;
    seen.add(author);
    hero.push(index);
    if (hero.length >= HERO_PICTURES) break;
  }
  return hero;
}

/**
 * GitHub stars for the projects that open a topic page: one request each, a dozen at most. A day
 * when any of them cannot be read keeps the numbers of the last good day, with that day's date.
 */
async function readStars(): Promise<NonNullable<WallPagesFile["repos"]>> {
  const names = [
    ...new Set(
      Object.values(WALL_TOPS).flatMap(top =>
        top.picks.flatMap(pick => (pick.repo ? [pick.repo] : []))
      )
    ),
  ];
  const token = process.env.GITHUB_TOKEN;
  try {
    const stars = Object.fromEntries(
      await Promise.all(
        names.map(async name => {
          const response = await fetch(`https://api.github.com/repos/${name}`, {
            headers: {
              Accept: "application/vnd.github+json",
              "User-Agent": "project-wall",
              ...(token ? { Authorization: `Bearer ${token}` } : {}),
            },
            signal: AbortSignal.timeout(15000),
          });
          const json = (await response.json()) as {
            stargazers_count?: number;
            pushed_at?: string;
          };
          if (!response.ok || !json.stargazers_count || !json.pushed_at)
            throw new Error(`${name}: ${response.status}`);
          return [
            name,
            { n: json.stargazers_count, d: json.pushed_at.slice(0, 10) },
          ] as const;
        })
      )
    );
    console.log(`Stars: read for ${names.length} repositories`);
    return { read: new Date().toISOString().slice(0, 10), stars };
  } catch (error) {
    console.warn(`Stars: kept as before (${(error as Error).message})`);
    const before = await fetch(`${WALL_BLOB_ORIGIN}/${WALL_PAGES_PATH}`, {
      signal: AbortSignal.timeout(15000),
    })
      .then(response => response.json() as Promise<WallPagesFile>)
      .catch(() => null);
    return before?.repos ?? { read: STARS_READ, stars: STARS };
  }
}

async function main() {
  const overrides = readOverrides();
  const blobToken = process.env.BLOB_READ_WRITE_TOKEN?.trim();
  const upload = args.has("upload");
  if (upload && !blobToken)
    throw new Error("Set BLOB_READ_WRITE_TOKEN to upload.");

  const posts = await loadPosts({
    cacheDir,
    token: process.env.CIRCLE_ADMIN_API?.trim(),
    maxRequests: Number(args.get("max-admin-requests") ?? 40),
    full: args.has("full"),
  });
  const online = blobToken
    ? await readPublished<WallFile>(WALL_JSON_PATH, blobToken)
    : null;
  const local = readLocal();
  // What was decided before: the published file when there is one, else the last local build.
  const before = new Map<number, WallItem>();
  const skippedBefore: Record<string, string> = {};
  for (const file of [local, isWallFile(online) ? online : null]) {
    if (!file) continue;
    for (const item of file.items) before.set(item.id, item);
    Object.assign(skippedBefore, file.skipped ?? {});
  }
  const onlineStems = new Set(
    (isWallFile(online) ? online.items : []).map(item => item.p)
  );
  const hasLocalFiles = (stem: string) =>
    fs.existsSync(path.join(outDir, "s", `${stem}.webp`)) &&
    fs.existsSync(path.join(outDir, "l", `${stem}.webp`));

  fs.mkdirSync(path.join(outDir, "s"), { recursive: true });
  fs.mkdirSync(path.join(outDir, "l"), { recursive: true });
  const hidden = new Set(overrides.hide);
  const ownerFile = path.resolve(cacheDir, "../project-authors.json");
  const authors: Record<string, [string, string]> = fs.existsSync(ownerFile)
    ? JSON.parse(fs.readFileSync(ownerFile, "utf8"))
    : {};
  const items: WallItem[] = [];
  const skipped: Record<string, string> = {};
  let looked = 0,
    kept = 0,
    unfetched = 0;
  await pool(posts, 4, async post => {
    if (hidden.has(post.id) || !candidates(post.pictures).length) return;
    const pick = overrides.pick[String(post.id)];
    const sig = fingerprint(post.pictures, pick);
    const prior = before.get(post.id);
    const owner = authors[post.id];
    // A wall-only refresh can retain a previously verified link to the same post.
    const u = owner
      ? owner[1] === post.author
        ? owner[0]
        : undefined
      : !fs.existsSync(ownerFile) &&
          prior?.a === post.author &&
          prior.s === post.slug
        ? prior.u
        : undefined;
    const base = {
      u,
      id: post.id,
      n: post.title,
      a: post.author,
      d: post.at.slice(0, 10),
      c: post.comments,
      t: post.topics,
      s: post.slug,
      f: 0 as const,
      sig,
    };
    // Already decided, and the picture is either online or on this disk.
    if (
      prior &&
      prior.sig === sig &&
      !prior.r &&
      (onlineStems.has(prior.p) || hasLocalFiles(prior.p))
    ) {
      items.push({
        ...base,
        p: prior.p,
        ar: prior.ar,
        col: prior.col,
        sc: prior.sc,
        h: prior.h,
        q: prior.q,
      });
      kept++;
      return;
    }
    if (pick === undefined && skippedBefore[String(post.id)] === sig) {
      skipped[String(post.id)] = sig;
      return;
    }
    looked++;
    const { chosen, complete } = await choose(
      post.id,
      post.pictures,
      path.join(cacheDir, "pictures"),
      pick
    );
    if (!complete) unfetched++;
    if (!chosen) {
      // Only a post whose pictures were all seen is remembered as having nothing to show.
      if (complete) skipped[String(post.id)] = sig;
      return;
    }
    fs.writeFileSync(
      path.join(outDir, "s", `${chosen.stem}.webp`),
      chosen.small
    );
    fs.writeFileSync(
      path.join(outDir, "l", `${chosen.stem}.webp`),
      chosen.large
    );
    items.push({
      ...base,
      p: chosen.stem,
      ar: chosen.ar,
      col: chosen.col,
      sc: chosen.sc,
      h: chosen.hero ? 1 : 0,
      q: chosen.quality,
      ...(complete ? {} : { r: 1 as const }),
    });
  });

  const postById = new Map(posts.map(post => [post.id, post]));
  // Newest first; posts of the same instant keep Circle's order.
  items.sort((a, b) => {
    const ta = postById.get(a.id)!.at,
      tb = postById.get(b.id)!.at;
    return ta < tb ? 1 : ta > tb ? -1 : b.id - a.id;
  });
  giveRoom(items, overrides);
  const years: Record<string, number> = {};
  for (const post of posts)
    years[post.at.slice(0, 4)] = (years[post.at.slice(0, 4)] ?? 0) + 1;
  const file: WallFile = {
    v: 1,
    generatedAt: new Date().toISOString(),
    asOf: posts
      .reduce((latest, post) => (post.at > latest ? post.at : latest), "")
      .slice(0, 10),
    total: posts.length,
    years,
    hero: pickHero(items, postById, overrides),
    items,
    skipped,
  };
  const json = JSON.stringify(file);
  fs.writeFileSync(path.join(outDir, "wall.json"), json);
  const compressed = zlib.brotliCompressSync(Buffer.from(json)).length;
  console.log(
    `Wall: ${items.length} of ${posts.length} posts have a picture to show (${kept} as before, ${looked} looked at, ${Object.keys(skipped).length} without a usable picture${unfetched ? `, ${unfetched} to look at again because a picture could not be fetched` : ""}) · ${file.hero.length} in the opening · wall.json ${(Buffer.byteLength(json) / 1024).toFixed(0)} KB (${(compressed / 1024).toFixed(0)} KB compressed)`
  );
  // The file behind the project pages and topic pages: every post, pictured or not.
  const pictured = new Map(items.map(item => [item.id, item]));
  const pages: WallPage[] = posts
    .filter(post => !hidden.has(post.id))
    .sort((a, b) => (a.at < b.at ? 1 : a.at > b.at ? -1 : b.id - a.id))
    .map(post => {
      const item = pictured.get(post.id);
      return {
        id: post.id,
        s: post.slug,
        u: item?.u,
        n: post.title,
        a: post.author,
        d: post.at.slice(0, 10),
        c: post.comments,
        t: post.topics,
        p: item?.p ?? "",
        ar: item?.ar ?? 0,
        col: item?.col ?? "",
        x: post.excerpt ?? "",
        k: post.links ?? [],
        h: hubsOf({
          title: post.title,
          topics: post.topics,
          links: post.links ?? [],
        }),
      };
    });
  const pagesFile: WallPagesFile = {
    v: 1,
    generatedAt: file.generatedAt,
    asOf: file.asOf,
    pages,
    repos: await readStars(),
  };
  const pagesJson = JSON.stringify(pagesFile);
  fs.writeFileSync(path.join(outDir, "pages.json"), pagesJson);
  console.log(
    `Pages: ${pages.length} projects, ${pages.filter(page => page.h.length).length} on a topic page, ${pages.filter(page => page.x).length} with an opening · pages.json ${(Buffer.byteLength(pagesJson) / 1024).toFixed(0)} KB (${(zlib.brotliCompressSync(Buffer.from(pagesJson)).length / 1024).toFixed(0)} KB compressed)`
  );
  if (unread.size)
    console.log(
      `Pictures that could not be used: ${[...unread].map(([reason, count]) => `${reason} × ${count}`).join(", ")}`
    );
  if (!upload || !blobToken) return;

  if (
    isWallFile(online) &&
    !args.has("force") &&
    items.length < online.items.length * 0.9
  )
    throw new Error(
      `New data has ${items.length} projects; online has ${online.items.length}. Use --force if this is right.`
    );
  const fresh = items.filter(item => !onlineStems.has(item.p));
  await pool(fresh, 8, async item => {
    for (const size of ["s", "l"] as const)
      await publishFile(
        `${WALL_BLOB_DIR}/${size}/${item.p}.webp`,
        fs.readFileSync(path.join(outDir, size, `${item.p}.webp`)),
        "image/webp",
        blobToken
      );
  });
  if (fresh.length)
    console.log(`Uploaded ${fresh.length} new pictures (two sizes each)`);
  await publishJson<WallPagesFile>(
    WALL_PAGES_PATH,
    pagesJson,
    blobToken,
    published => published.generatedAt === pagesFile.generatedAt
  );
  await publishJson<WallFile>(
    WALL_JSON_PATH,
    json,
    blobToken,
    published => published.generatedAt === file.generatedAt
  );
  // Pictures no post uses any more go once a week; yesterday's stay a day for pages still open.
  if (args.has("full") || args.has("clean") || new Date().getUTCDay() === 1) {
    const keepStems = new Set([...items.map(item => item.p), ...onlineStems]);
    for (const size of ["s", "l"]) {
      const keep = [...keepStems].map(
        stem => `${WALL_BLOB_DIR}/${size}/${stem}.webp`
      );
      const removed = await removeOthers(
        `${WALL_BLOB_DIR}/${size}/`,
        keep,
        blobToken
      );
      if (removed)
        console.log(`Removed ${removed} unused pictures from ${size}/`);
    }
  }
}

main().catch(error => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});

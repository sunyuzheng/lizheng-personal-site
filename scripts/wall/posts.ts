/**
 * The project posts, read from Circle's Admin API (docs/project-wall.md).
 *
 * Admin API requests count against the community's monthly allowance, so the
 * list is kept between runs: Circle returns posts newest first, which means
 * one request a day brings in the new ones, and the whole space (about ten
 * requests) is read again once a week to pick up edits, deletions and comment
 * counts. Only what the wall shows is kept: no e-mail addresses, no post text.
 */
import fs from "node:fs";
import path from "node:path";
import { displayName } from "../community/circle";

const ADMIN_API = "https://app.circle.so/api/admin/v2";
/** Share Your Projects. */
export const PROJECTS_SPACE_ID = 1391825;
const PER_PAGE = 100;
const FULL_READ_DAYS = 7;
const DAY = 24 * 60 * 60 * 1000;

/** The space's topics (community-topics-taxonomy, 2026-07-23); 学员项目 marks course work. */
const TOPICS: Record<number, string> = {
  542997: "作品与实验",
  542998: "副业在做",
  542999: "主线项目",
  543000: "产品亮相",
  543001: "已有付费",
  543002: "开源项目",
  543003: "项目复盘",
};

export interface Picture {
  url: string;
  /** Width in pixels when Circle recorded it. */
  width?: number;
  cover?: true;
}

export interface WallPost {
  id: number;
  title: string;
  slug: string;
  author: string;
  /** Who posted, to keep the opening to one picture per member. Not published. */
  authorId: number;
  /** ISO time the post was published. */
  at: string;
  comments: number;
  topics: string[];
  /** The cover, then the pictures in the post, in order. */
  pictures: Picture[];
}

interface PostsCache {
  fetchedAt: number;
  fullAt: number;
  posts: WallPost[];
}

interface RawAttachment {
  content_type?: string | null;
  url?: string | null;
  metadata?: { width?: number } | null;
}

interface RawPost {
  id?: number;
  status?: string;
  name?: string | null;
  slug?: string | null;
  published_at?: string | null;
  created_at?: string | null;
  user_id?: number;
  user_name?: string | null;
  comments_count?: number;
  topics?: number[] | null;
  cover_image_url?: string | null;
  tiptap_body?: { inline_attachments?: RawAttachment[] | null } | null;
}

const sleep = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

async function getJson(url: string, token: string) {
  for (let attempt = 0; attempt < 5; attempt++) {
    const response = await fetch(url, {
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/json",
        // Circle rejects requests without a browser-like user agent.
        "User-Agent": "Mozilla/5.0",
      },
    });
    if (response.ok) return response.json();
    if (response.status !== 429 && response.status < 500)
      throw new Error(`Circle posts ${response.status}`);
    const retryAfter = Number(response.headers.get("retry-after") ?? 0);
    await sleep(Math.max(retryAfter * 1000, 2000 * 2 ** attempt));
  }
  throw new Error("Circle posts kept failing");
}

export function cleanTitle(value?: string | null) {
  return String(value ?? "")
    .normalize("NFC")
    .replace(/[\p{Cc}\p{Cf}]/gu, " ")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/^#+\s*/, "");
}

export function toWallPost(raw: RawPost): WallPost | null {
  const title = cleanTitle(raw.name);
  const at = raw.published_at || raw.created_at;
  if (!raw.id || !raw.slug || !title || !at || raw.status !== "published")
    return null;
  const pictures: Picture[] = [];
  if (raw.cover_image_url && /^https:\/\//.test(raw.cover_image_url))
    pictures.push({ url: raw.cover_image_url, cover: true });
  for (const item of raw.tiptap_body?.inline_attachments ?? []) {
    const type = item.content_type ?? "";
    if (!type.startsWith("image/") || type === "image/gif") continue;
    if (!item.url || !/^https:\/\//.test(item.url)) continue;
    pictures.push({ url: item.url, width: item.metadata?.width });
  }
  return {
    id: raw.id,
    title,
    slug: raw.slug,
    author: displayName({ name: raw.user_name }),
    authorId: raw.user_id ?? 0,
    at,
    comments: raw.comments_count ?? 0,
    topics: (raw.topics ?? []).map(id => TOPICS[id]).filter(Boolean),
    pictures,
  };
}

async function readPage(token: string, page: number) {
  const url = `${ADMIN_API}/posts?space_id=${PROJECTS_SPACE_ID}&status=published&per_page=${PER_PAGE}&page=${page}`;
  const json = (await getJson(url, token)) as {
    records?: RawPost[];
    has_next_page?: boolean;
    count?: number;
  };
  return {
    posts: (json.records ?? [])
      .map(toWallPost)
      .filter((post): post is WallPost => post !== null),
    raw: json.records?.length ?? 0,
    more: Boolean(json.has_next_page),
    count: typeof json.count === "number" ? json.count : null,
  };
}

/**
 * The published project posts, newest first. With a cache from an earlier run
 * this is one request; without one, or once a week, the whole space.
 */
export async function loadPosts(options: {
  cacheDir: string;
  token?: string;
  maxRequests: number;
  full?: boolean;
}): Promise<WallPost[]> {
  const file = path.join(options.cacheDir, "posts.json");
  const cached: PostsCache | null = fs.existsSync(file)
    ? (JSON.parse(fs.readFileSync(file, "utf8")) as PostsCache)
    : null;
  const save = (cache: PostsCache) => {
    fs.mkdirSync(options.cacheDir, { recursive: true });
    fs.writeFileSync(file, JSON.stringify(cache));
  };
  const day = (time: number) => new Date(time).toISOString().slice(0, 10);
  const { token } = options;
  if (!token) {
    if (!cached)
      throw new Error(
        "Set CIRCLE_ADMIN_API (Circle Admin API v2 token) first."
      );
    console.log(
      `Posts: ${cached.posts.length} from cache (${day(cached.fetchedAt)})`
    );
    return cached.posts;
  }

  if (
    cached &&
    !options.full &&
    Date.now() - cached.fullAt < FULL_READ_DAYS * DAY
  ) {
    const first = await readPage(token, 1);
    const fresh = new Map(first.posts.map(post => [post.id, post]));
    const known = new Set(cached.posts.map(post => post.id));
    const added = first.posts.filter(post => !known.has(post.id));
    // The first page also refreshes the titles and comment counts of the newest hundred.
    const posts = [
      ...added,
      ...cached.posts.map(post => fresh.get(post.id) ?? post),
    ].sort((a, b) => b.id - a.id);
    // A page with nothing known on it means more than a page of new posts, and a count far from
    // Circle's means deletions: both are settled by reading everything.
    const reachesKnown = first.posts.some(post => known.has(post.id));
    const drift =
      first.count === null ? 0 : Math.abs(first.count - posts.length);
    if (reachesKnown && drift <= 12) {
      console.log(
        `Posts: ${posts.length} (${added.length} new since ${day(cached.fetchedAt)}; full read ${day(cached.fullAt)}; 1 Admin API request)`
      );
      save({ fetchedAt: Date.now(), fullAt: cached.fullAt, posts });
      return posts;
    }
    console.log(
      `Posts: the list has ${posts.length}, Circle counts ${first.count}; reading in full.`
    );
  }

  const posts: WallPost[] = [];
  let requests = 0;
  for (let page = 1; ; page++) {
    if (requests >= options.maxRequests)
      throw new Error(
        `Reading every post needs more than ${options.maxRequests} Admin API requests; raise --max-admin-requests if that is expected.`
      );
    const result = await readPage(token, page);
    requests++;
    posts.push(...result.posts);
    if (!result.more || !result.raw) break;
    await sleep(150);
  }
  posts.sort((a, b) => b.id - a.id);
  console.log(
    `Posts: ${posts.length} read in full (${requests} Admin API requests)`
  );
  save({ fetchedAt: Date.now(), fullAt: Date.now(), posts });
  return posts;
}

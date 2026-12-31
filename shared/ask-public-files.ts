/**
 * What readers see, from files (2026-10-04). The user asked that 别人在问什么, the public answer
 * pages and shared answers be written when they change rather than read from the database for each
 * reader, so they stay up while the database or Ops is down. Both sites read one private Vercel Blob
 * store with its own token (ASK_FILES_BLOB_TOKEN; never this project's BLOB_READ_WRITE_TOKEN, which
 * is the community map's public store):
 *
 * - public/: Ops writes, whenever they change, the lists, each published answer (by id and by its
 *   page's address), each topic's newest questions, each day's questions and the list of days, and
 *   a heartbeat after every complete export (ask-lizheng-ops shared/public-files.ts); since
 *   2026-10-15 no page here reads every question (the owner: assume 1,000,000). While the
 *   heartbeat is a few minutes old the files are the answer, and a question they do not have is
 *   gone; otherwise Ops is asked, and only when Ops cannot answer either do the last files stand in.
 *   So a broken export can never keep a withdrawn question up.
 * - share/<day>/<slug>.json: this site writes an answer's copy when its page is made (since
 *   2026-10-14 as the answer is archived, just after replying to Builder) and again when it is shared.
 *   The page still reads the live record (a deleted record is gone at once, and the view is counted)
 *   and uses the copy only when the database cannot answer. Ops deletes the copy before the record.
 *   The copy is the conversation's first question alone: Ops deletes a follow-up without touching
 *   the copy, so its text is never kept there.
 */
import { get, put } from "@vercel/blob";
import { randomUUID } from "node:crypto";
import { AccessError, redis } from "./ask-access.js";
import { OPS_PREFIX, type Sender } from "./ask-ops-storage.js";
import { archivedAnswer } from "./ask-archive-answer.js";
import { checkCourseSources } from "./ask-course-source.js";
import { fetchOpsJson, OPS_GATEWAY_MAX_RESPONSE_BYTES, OPS_UUID } from "./ask-ops-gateway.js";
import { isMoved, readShare, SHARE_DAY, SHARE_SLUG, type SharedAnswer } from "./ask-share-link.js";

export const PUBLIC_FILES = {
  state: "public/state.json",
  lists: "public/lists.json",
  recent: "public/recent.json",
  detail: (publicId: string) => `public/detail/${publicId}.json`,
  page: (day: string, slug: string) => `public/page/${day}/${slug}.json`,
  topic: (topic: string) => `public/topic/${topic}.json`,
  day: (day: string) => `public/days/${day}.json`,
  days: "public/days.json",
};
const DAY = /^\d{4}-\d{2}-\d{2}$/, SLUG = /^[a-z0-9]{1,40}(?:-[a-z0-9]{1,40}){0,4}$/, TOPIC = /^[a-f0-9]{32}$/;
// A file of one question, topic or day: while the files are fresh, its absence means there is none.
const ONE_OF = /^public\/(detail|page|topic|days)\//;
export const shareFile = (day: string, slug: string) => `share/${day}/${slug}.json`;
// Ops beats the heartbeat every minute; three minutes leaves room for a late or skipped run.
const FRESH_MS = 180_000;
const TOKEN = /^vercel_blob_rw_[A-Za-z0-9]+_\S+$/;

export type FileReader = (pathname: string) => Promise<string | null>;
export type FileWriter = (pathname: string, body: string) => Promise<void>;
function token() {
  const value = process.env.ASK_FILES_BLOB_TOKEN?.trim();
  return value && TOKEN.test(value) ? value : null;
}
// One reader per warm instance. Rotating the credential also discards its heartbeat and indexes.
let active: { key: string; read: FileReader } | undefined;
/** Reads a file past the cache, so a file Ops just removed is not read back. */
export function fileReader(): FileReader | null {
  const key = token();
  if (!key) { active = undefined; return null; }
  if (active?.key === key) return active.read;
  // Only three public indexes. Each actual GET still requires the matching ETag to reuse bytes.
  const indexes = new Map<string, { etag: string; body: string }>();
  const read: FileReader = async pathname => {
    const prior = indexes.get(pathname);
    const result = await get(pathname, { access: "private", token: key, useCache: false, abortSignal: AbortSignal.timeout(5_000),
      ...(prior && { ifNoneMatch: prior.etag }) });
    if (!result) { indexes.delete(pathname); return null; }
    if (result.statusCode === 304 && prior) return prior.body;
    if (result.statusCode !== 200 || !result.stream || (result.blob.size ?? 0) > OPS_GATEWAY_MAX_RESPONSE_BYTES) throw new Error("file_unreadable");
    const body = await new Response(result.stream).text();
    if (result.blob.etag && [PUBLIC_FILES.lists, PUBLIC_FILES.recent, PUBLIC_FILES.days].includes(pathname)) {
      indexes.set(pathname, { etag: result.blob.etag, body });
    } else indexes.delete(pathname);
    return body;
  };
  active = { key, read };
  return read;
}
export function fileWriter(): FileWriter | null {
  const key = token();
  if (!key) return null;
  return async (pathname, body) => {
    await put(pathname, body, { access: "private", token: key, allowOverwrite: true, addRandomSuffix: false,
      contentType: "application/json; charset=utf-8", cacheControlMaxAge: 60, abortSignal: AbortSignal.timeout(5_000) });
  };
}

/** Which file holds one of Ops' public reads; the older paged list has none. */
export function publicFileFor(opsPath: string): string | null {
  const url = new URL(opsPath, "https://ops.invalid");
  const p = url.searchParams, keys = [...p.keys()].sort().join();
  if (url.pathname !== "/api/discovery") return null;
  const action = p.get("action");
  if (action === "lists" && keys === "action") return PUBLIC_FILES.lists;
  if (action === "days" && keys === "action") return PUBLIC_FILES.days;
  if (action === "detail" && keys === "action,public_id" && OPS_UUID.test(p.get("public_id") || "")) return PUBLIC_FILES.detail(p.get("public_id")!);
  if (action === "page" && keys === "action,day,slug" && DAY.test(p.get("day") || "") && SLUG.test(p.get("slug") || ""))
    return PUBLIC_FILES.page(p.get("day")!, p.get("slug")!);
  if (action === "topic" && keys === "action,topic_key" && TOPIC.test(p.get("topic_key") || "")) return PUBLIC_FILES.topic(p.get("topic_key")!);
  if (action === "day" && keys === "action,day" && DAY.test(p.get("day") || "")) return PUBLIC_FILES.day(p.get("day")!);
  return null;
}

// Share a single in-flight check per reader. No answer, topic, day or share copy lives here.
type Heartbeat = { until: number; recentEpoch?: number; recent?: Promise<string | null> };
type Check = { at: number; result: Promise<Heartbeat> };
let checks = new WeakMap<FileReader, Check>();
export function forgetHeartbeat() { checks = new WeakMap(); }
async function refresh(read: FileReader, now: number, previous?: Check) {
  const next: Heartbeat = { until: now };
  try {
    const raw = await read(PUBLIC_FILES.state);
    const state = raw === null ? null : JSON.parse(raw);
    const checked = Date.parse(String(state?.checked_at));
    if (state?.v === 1 && Number.isSafeInteger(state.epoch) && Number.isFinite(checked) && checked - now < 60_000) {
      next.until = checked + FRESH_MS;
      if (now < next.until && state.recent_v === 1) {
        next.recentEpoch = state.epoch;
        // Carry links across checks only when a newer, completed export confirms the same
        // version. A stalled export, rollback or repeated timestamp requires a new file read.
        if (previous && previous.at < checked && checked <= now) {
          const prior = await previous.result;
          if (now < prior.until && prior.until < next.until && prior.recentEpoch === state.epoch) next.recent = prior.recent;
        }
      }
    }
  } catch { /* Ask Ops without a trustworthy heartbeat. */ }
  return next;
}

function filesFresh(read: FileReader, now: number) {
  const previous = checks.get(read);
  if (previous && now >= previous.at && now - previous.at < 15_000) return previous.result;
  const result = refresh(read, now, previous);
  checks.set(read, { at: now, result });
  return result;
}
function object(raw: string): Record<string, unknown> {
  const value = JSON.parse(raw);
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error("file_unreadable");
  return value as Record<string, unknown>;
}

/** Where a read came from: the fresh files, Ops, or the last files while Ops could not answer. */
export type PublicSource = "files" | "ops" | "last-files";

/**
 * One of Ops' public reads (lists, index, a question's detail): from its file while the files are
 * fresh, otherwise from Ops, and from the last file only when Ops cannot answer. Errors are Ops':
 * public_item_unavailable (404) for a question that is not published. `onSource` hears where the
 * answer came from (the routes say it in X-Ask-Public-Source, to check the files are used).
 */
export async function publicJson(opsPath: string, options: {
  read?: FileReader | null; ops?: typeof fetchOpsJson; now?: number; onSource?: (source: PublicSource) => void;
  recentOnly?: boolean;
} = {}) {
  const ops = options.ops ?? fetchOpsJson;
  const heard = options.onSource ?? (() => {});
  const read = options.read === undefined ? fileReader() : options.read;
  const file = publicFileFor(opsPath);
  const fromOps = async () => { const value = await ops(opsPath, { method: "GET" }); heard("ops"); return value; };
  if (!read || !file) return fromOps();
  const now = options.now ?? Date.now();
  const state = await filesFresh(read, now);
  if (now < state.until) {
    // Only the related links on a question page need this subset. Never use it as a last
    // resort: a previous exporter, a partial write or a rollback may have left it behind.
    if (options.recentOnly && file === PUBLIC_FILES.lists && state.recentEpoch !== undefined) {
      try {
        const raw = await (state.recent ??= read(PUBLIC_FILES.recent));
        const value = raw && object(raw);
        if (value && value.v === 1 && value.epoch === state.recentEpoch && Array.isArray(value.recent)) {
          heard("files");
          return value;
        }
      } catch { /* The full list below has the same recent cards. */ }
      state.recent = undefined; // Retry on the next read, even during this check.
    }
    let raw: string | null | undefined;
    try { raw = await read(file); } catch { raw = undefined; }
    if (raw !== undefined) {
      if (raw === null && ONE_OF.test(file)) { heard("files"); throw new AccessError("public_item_unavailable", 404); }
      if (raw !== null) { try { const value = object(raw); heard("files"); return value; } catch { /* ask Ops */ } }
    }
  }
  try { return await fromOps(); }
  catch (error) {
    // Ops answered (a question that is not published): that stands. Ops could not answer: the last file.
    if (error instanceof AccessError && error.status !== 503) throw error;
    try { const raw = await read(file); if (raw !== null) { const value = object(raw); heard("last-files"); return value; } } catch { /* none */ }
    throw error;
  }
}

/** Keeps a copy of a shared answer for when the database cannot answer: the conversation's first
 * question and its answer, never its follow-ups. Never fails the share. */
export async function saveShareCopy(share: SharedAnswer, write: FileWriter | null = fileWriter()) {
  if (!write) return false;
  try {
    const { day, slug, question, answer, intent, created_at } = share;
    checkCourseSources(answer.sources);
    await write(shareFile(day, slug), JSON.stringify({ v: 1, day, slug, question, answer, intent, created_at }));
    return true;
  } catch { return false; }
}

/** Writes one page's copy as its live record reads now; false when it could not (the page stands without it). */
export async function copySharedAnswer(day: string, slug: string, write: FileWriter | null = fileWriter(), send: Sender = redis) {
  if (!write || !SHARE_DAY.test(day) || !SHARE_SLUG.test(slug) || slug.length > 120) return false;
  // Ops holds the same lock while replacing a conversation. An in-flight copy must finish before
  // that replacement, so it cannot restore an old question after the owner has removed its text.
  const lock = OPS_PREFIX + "share-copy-lock:" + day + ":" + slug, token = randomUUID();
  let held = false;
  try {
    held = await send(["SET", lock, token, "NX", "PX", 120_000]) === "OK";
    if (!held) return false;
    const share = await readShare(day, slug, { reader: false, send });
    return share && !isMoved(share) ? await saveShareCopy(share, write) : false;
  } catch { return false; }
  finally {
    if (held) try {
      await send(["EVAL", "if redis.call('GET',KEYS[1])==ARGV[1] then return redis.call('DEL',KEYS[1]) end return 0", 1, lock, token]);
    } catch { /* The lock expires; copying must never fail the share itself. */ }
  }
}

/** A shared answer's copy, or null: only while the database cannot say whether it is still shared. */
export async function readShareCopy(day: string, slug: string, read: FileReader | null = fileReader()): Promise<SharedAnswer | null> {
  if (!read || !SHARE_DAY.test(day) || !SHARE_SLUG.test(slug) || slug.length > 120) return null;
  try {
    const raw = await read(shareFile(day, slug));
    if (raw === null) return null;
    const value = object(raw);
    const answer = archivedAnswer(value.answer, true, "display");
    if (value.v !== 1 || value.day !== day || value.slug !== slug || typeof value.question !== "string" || !value.question.trim() ||
        answer.status !== "answered" || typeof value.intent !== "string" || typeof value.created_at !== "string") return null;
    return { day, slug, question: value.question.trim(), answer, intent: value.intent, created_at: value.created_at, turns: [] };
  } catch { return null; }
}

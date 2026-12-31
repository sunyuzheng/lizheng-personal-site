/**
 * Each answer's own page, ask.lizheng.ai/s/<date>/<word>: the day it was asked (Beijing time, the
 * record's own day) and an English word for its topic, which the model gave the answer (word-2,
 * word-3… when a day repeats one). The page shows the question and the answer, never the situation
 * (which is not kept). The owner's rules (2026-10-04): what can be shared goes to search engines,
 * every page; sharing is a feature, not consent (asking already is), so a link stays and is never
 * withdrawn by its asker.
 *
 * Since 2026-10-14 (the owner: 问完这个页面就生成了，url就固定了，不需要点分享才能分享；提问人只是贡献
 * 了一个问题，剩下都是我们的) the page is made when the answer is archived (ask-ops-storage.ts,
 * OPS_FINISH_SCRIPT), under the word Builder sends with it, for every answered v4 question except one
 * asked about the asker's own situation (apply), and Builder puts its address in the result. A question
 * shown in 别人在问什么 links to this same page.
 *
 * This endpoint remains for two things. An answer about the asker's situation gets a page only when
 * its asker makes one: Builder hands the asking page, with each answered v4 result, the record id, the
 * word and a proof (HMAC-SHA256 of "ask-share:v1:<record_id>:<word>" under the quota-store key, which
 * this site holds as ASK_QUOTA_STORE_SECRET), so only that page can, and only under that word. And the
 * share itself: the asker copying, sending or showing the QR code, which the page reports once (auto
 * false); that is what Ops counts as a share. Pages from before 2026-10-14 also ask here for an
 * answer's address as it arrives (`auto`), and find the one already made. A word, once taken on a day,
 * stays with its record: a deleted record never hands its address to another question. The page reads
 * the live record each time, so a record deleted in Ops is gone at once.
 *
 * A share may also give back one of today's questions: once a day per quota subject, only when one
 * was used, never for Founding Members (unlimited) and never inside WeChat or the iPhone app, where
 * the pages do not offer it. Ops' usage panel counts shares, bonuses and share page views, as numbers.
 * Fixed scripts over fixed keys; never an arbitrary Redis relay.
 */
import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { AccessError, redis, type AskIdentity } from "./ask-access.js";
import { archivedAnswer, type ArchivedAnswer } from "./ask-archive-answer.js";
import { CONVERSATION_HEAD_LUA, OPS_PREFIX, PAGE_ADDRESS_LUA, PAGE_SLUG, PAGE_WORD } from "./ask-ops-storage.js";
import { USAGE_PREFIX, USAGE_TTL_SECONDS, usageDay } from "./ask-usage.js";

export const SHARE_ORIGIN = "https://ask.lizheng.ai";
export const SHARE_DAY = /^\d{4}-\d{2}-\d{2}$/;
/** The model's word: one to four lowercase English words. */
export const SHARE_WORD = PAGE_WORD;
/** An address: the word, with -2, -3… when the day already had it. */
export const SHARE_SLUG = PAGE_SLUG;
export const SHARE_BODY_LIMIT = 2048;
export const SHARE_SURFACES = ["home", "ask", "app"] as const;
const UUID = /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/;
const QUOTA_LIMIT = 3;
// Every shared record, by when it was shared, for the sitemap.
const SHARES_KEY = `${OPS_PREFIX}shares`;
const QUOTA_RETENTION_SECONDS = 172_800;

export type ShareSurface = (typeof SHARE_SURFACES)[number];
export type ShareProof = { record_id: string; word: string; proof: string };
export type ShareRequest = ShareProof & { surface: ShareSurface; bonus: boolean; auto: boolean };
export type ShareBonus = "granted" | "claimed" | "unused" | "unlimited" | "off";
type Sender = (command: (string | number)[]) => Promise<unknown>;

export const shareUrl = (day: string, slug: string) => `${SHARE_ORIGIN}/s/${day}/${slug}`;
const invalid = (): never => { throw new AccessError("invalid_request", 400); };
const unavailable = (): never => { throw new AccessError("share_unavailable"); };
const counting = () => process.env.ASK_USAGE_ENABLED !== "false";
const usageKeys = (now: number) => [`${USAGE_PREFIX}day:${usageDay(now)}`, `${USAGE_PREFIX}total`];

/** What a page may send to share one answer; nothing else. */
export function shareRequest(value: unknown, host: string): ShareRequest {
  if (!value || typeof value !== "object" || Array.isArray(value)) invalid();
  const r = value as Record<string, unknown>;
  // Pages before 2026-10-13 send no `auto`.
  const keys = Object.keys(r).sort().join();
  if ((keys !== "bonus,proof,record_id,surface,word" && keys !== "auto,bonus,proof,record_id,surface,word") ||
      ("auto" in r && typeof r.auto !== "boolean") || typeof r.record_id !== "string" || !UUID.test(r.record_id) ||
      typeof r.word !== "string" || !SHARE_WORD.test(r.word) || r.word.length > 40 ||
      typeof r.proof !== "string" || !/^[a-f0-9]{64}$/.test(r.proof)) invalid();
  // The homepage shares from www; ask.lizheng.ai and the app (the same page) from ask.
  const surfaces: readonly string[] = host === "www.lizheng.ai" ? ["home"] : ["ask", "app"];
  if (!surfaces.includes(r.surface as string) || typeof r.bonus !== "boolean") invalid();
  return { record_id: r.record_id as string, word: r.word as string, proof: r.proof as string,
    surface: r.surface as ShareSurface, bonus: r.bonus as boolean, auto: r.auto === true };
}

/** Builder's proof that this page received this record, and this word with it. */
export function verifyShareProof(request: ShareProof) {
  const secret = process.env.ASK_QUOTA_STORE_SECRET;
  if (!secret || !/^[a-f0-9]{64}$/.test(secret)) unavailable();
  const expected = createHmac("sha256", secret!).update(`ask-share:v1:${request.record_id}:${request.word}`).digest();
  if (!timingSafeEqual(expected, Buffer.from(request.proof, "hex"))) throw new AccessError("invalid_share", 403);
}

// KEYS: the record, its deletion tombstone, the list of shared records. ARGV: prefix, record id,
// word, time, count (0|1), surface, usage day key, usage total key, ttl, time (ms). Only an answered
// v4 record, still there, can be shared. A shared record keeps its address; otherwise it takes the
// first free word of its day (word, word-2…). Counts each record's share once. A follow-up shares
// its conversation's page (CONVERSATION_HEAD_LUA), which takes the address if it has none.
export const SHARE_SCRIPT = `${PAGE_ADDRESS_LUA}${CONVERSATION_HEAD_LUA}
if redis.call('EXISTS',KEYS[2])==1 or redis.call('EXISTS',KEYS[1])==0 then return {'GONE','',''} end
local row=redis.call('HMGET',KEYS[1],'status','notice_version','answer','day','share_slug','conversation_id')
local day=row[4]
if row[1]~='answered' or row[2]~='v4' or not row[3] or row[3]=='' or not day or day=='' then return {'UNSHAREABLE','',''} end
local page,id=KEYS[1],ARGV[2]
local head=conversation_head(ARGV[1],row[6])
if head and head~=id then
 local h=redis.call('HMGET',ARGV[1]..'record:'..head,'status','day','share_slug')
 if h[1]~='answered' or not h[2] or h[2]=='' then return {'GONE','',''} end
 page,id,day,row[5]=ARGV[1]..'record:'..head,head,h[2],h[3]
end
if row[5] and row[5]~='' then return {'SHARED',row[5],day} end
local slug=take_address(ARGV[1],day,ARGV[3],id)
if slug=='' then return {'FULL','',''} end
redis.call('HSET',page,'share_slug',slug,'shared_at',ARGV[4])
redis.call('ZADD',KEYS[3],tonumber(ARGV[10]),id)
if ARGV[5]=='1' then
 for _,key in ipairs({ARGV[7],ARGV[8]}) do
  redis.call('HINCRBY',key,ARGV[6]..':share',1)
  redis.call('HINCRBY',key,'all:share',1)
 end
 redis.call('EXPIRE',ARGV[7],tonumber(ARGV[9]))
end
return {'NEW',slug,day}`;

// At most this many questions of a conversation on its page (the first and its follow-ups).
export const SHARE_TURNS_MAX = 40;
// KEYS: the address. ARGV: prefix, day, slug, count (0|1), usage day key, usage total key, ttl, most
// questions. The page exists only while its record does, still shared under this address and day,
// answered under the v4 notice. It is its conversation's (CONVERSATION_HEAD_LUA): the first answered
// question, then each follow-up answered after it, in the order asked; a follow-up's own address from
// before 2026-10-15 moves to it ({'MOVED', day, slug}), and is gone with it. A question asked again
// right after itself (a retry whose first try was answered but never reached the page) shows once.
// Returns {'OK'} and then question, answer, intent, created_at for each question shown.
// A public page already has the head. ARGV[9] may request a short reply if it has no follow-ups.
export const SHARE_PAGE_SCRIPT = `${CONVERSATION_HEAD_LUA}
local id=redis.call('GET',KEYS[1])
if not id or redis.call('EXISTS',ARGV[1]..'deleted:'..id)==1 then return {'MISSING'} end
local fields={'question','answer','intent','created_at','status','notice_version'}
local row=redis.call('HMGET',ARGV[1]..'record:'..id,'share_slug','day','status','notice_version','question','answer','intent','created_at','conversation_id')
if row[1]~=ARGV[3] or row[2]~=ARGV[2] or row[3]~='answered' or row[4]~='v4' or not row[5] or not row[6] then return {'MISSING'} end
local head=conversation_head(ARGV[1],row[9]) or id
local first={row[5],row[6],row[7] or '',row[8] or ''}
if head~=id then
 local h=redis.call('HMGET',ARGV[1]..'record:'..head,'share_slug','day',unpack(fields))
 if h[7]~='answered' or h[8]~='v4' or not h[3] or not h[4] then return {'MISSING'} end
 if h[1] and h[1]~='' and h[2] and h[2]~='' then return {'MOVED',h[2],h[1]} end
 -- Its conversation's first question never had an address: the conversation is shown here.
 first={h[3],h[4],h[5] or '',h[6] or ''}
end
if ARGV[4]=='1' then
 redis.call('HINCRBY',ARGV[5],'all:share_view',1)
 redis.call('EXPIRE',ARGV[5],tonumber(ARGV[7]))
 redis.call('HINCRBY',ARGV[6],'all:share_view',1)
end
local out={'OK',first[1],first[2],first[3],first[4]}
local most=tonumber(ARGV[8]) or 1
local after,shown=false,first[1]
for _,other in ipairs(redis.call('ZRANGE',ARGV[1]..'conversation:'..(row[9] or ''),0,-1)) do
 if #out>=1+4*most then break end
 if other==head then after=true
 elseif after then
  local t=redis.call('HMGET',ARGV[1]..'record:'..other,unpack(fields))
  if t[5]=='answered' and t[6]=='v4' and t[1] and t[2] and t[1]~=shown then
   out[#out+1]=t[1];out[#out+1]=t[2];out[#out+1]=t[3] or '';out[#out+1]=t[4] or ''
   shown=t[1]
  end
 end
end
-- A real conversation still needs the full head for the same archivedAnswer checks as a share.
if ARGV[4]=='0' and ARGV[9]=='followups' and #out==5 then return {'NO_FOLLOWUPS'} end
return out`;

// KEYS: today's used count, pending reservations and bonus mark of one quota subject (the keys
// Builder's quota script keeps). ARGV: now (seconds), when the mark expires. One question back a
// day, only when one was used: the count never goes below zero.
export const SHARE_BONUS_SCRIPT = `
local used=tonumber(redis.call('GET',KEYS[1]) or '0')
local pending=redis.call('ZCOUNT',KEYS[2],'('..ARGV[1],'+inf')
if redis.call('EXISTS',KEYS[3])==1 then return {'CLAIMED',used,pending} end
if used<1 then return {'UNUSED',used,pending} end
redis.call('DECR',KEYS[1])
redis.call('SET',KEYS[3],'1')
redis.call('EXPIREAT',KEYS[3],tonumber(ARGV[2]))
return {'GRANTED',used-1,pending}`;

// KEYS: usage day, usage total. ARGV: ttl, then the fields to count once.
export const SHARE_COUNT_SCRIPT = `
for i=2,#ARGV do
 redis.call('HINCRBY',KEYS[1],ARGV[i],1)
 redis.call('HINCRBY',KEYS[2],ARGV[i],1)
end
redis.call('EXPIRE',KEYS[1],tonumber(ARGV[1]))
return 1`;

/** Marks the record shared, or finds its address; returns where it is and whether it is new. */
export async function createShare(request: ShareRequest, now = Date.now(), send: Sender = redis) {
  verifyShareProof(request);
  const [dayKey, totalKey] = usageKeys(now);
  const result = await send(["EVAL", SHARE_SCRIPT, 3, `${OPS_PREFIX}record:${request.record_id}`, `${OPS_PREFIX}deleted:${request.record_id}`,
    SHARES_KEY, OPS_PREFIX, request.record_id, request.word, new Date(now).toISOString(), counting() && !request.auto ? 1 : 0, request.surface,
    dayKey, totalKey, USAGE_TTL_SECONDS, now]);
  if (!Array.isArray(result) || result.length !== 3 || result.some(value => typeof value !== "string")) unavailable();
  const [code, slug, day] = result as string[];
  if (code === "GONE" || code === "UNSHAREABLE") throw new AccessError("share_not_found", 404);
  if (!["NEW", "SHARED"].includes(code) || !SHARE_SLUG.test(slug) || !SHARE_DAY.test(day)) unavailable();
  return { url: shareUrl(day, slug), day, slug, first: code === "NEW" };
}

/** The Beijing day the quota counts, and when its keys expire (as Builder's quota script sets them). */
export function quotaDay(now = Date.now()) {
  const day = new Date(now + 8 * 3_600_000).toISOString().slice(0, 10);
  const reset = Date.parse(`${day}T00:00:00+08:00`) / 1000 + 86_400;
  return { day, expires: reset + QUOTA_RETENTION_SECONDS };
}
function bonusKeys(subject: string, day: string) {
  // Builder's quota keys: ask-quota:v1:{sha256(subject)}:<day>:used and :pending (server/quota.py).
  const prefix = `ask-quota:v1:{${createHash("sha256").update(subject, "ascii").digest("hex")}}:${day}:`;
  return [`${prefix}used`, `${prefix}pending`, `${prefix}share-bonus`];
}

/** Counts the share of an address made earlier, when it was made as the answer arrived (`auto`). */
export async function countShare(surface: ShareSurface, now = Date.now(), send: Sender = redis) {
  if (!counting()) return;
  await send(["EVAL", SHARE_COUNT_SCRIPT, 2, ...usageKeys(now), USAGE_TTL_SECONDS, `${surface}:share`, "all:share"]);
}

/** One reader of a public question's shared link (ask.lizheng.ai/q/<id>): counted with the shared
 * pages' readers, as /s/ pages count theirs (SHARE_PAGE_SCRIPT). */
export async function countShareView(now = Date.now(), send: Sender = redis) {
  if (!counting()) return;
  await send(["EVAL", SHARE_COUNT_SCRIPT, 2, ...usageKeys(now), USAGE_TTL_SECONDS, "all:share_view"]);
}

/** Gives back one of today's questions for a share, at most once a day. */
export async function claimShareBonus(identity: AskIdentity, surface: ShareSurface, now = Date.now(), send: Sender = redis):
  Promise<{ bonus: ShareBonus; remaining?: number }> {
  if (identity.tier === "founding") return { bonus: "unlimited" };
  const { day, expires } = quotaDay(now);
  const result = await send(["EVAL", SHARE_BONUS_SCRIPT, 3, ...bonusKeys(identity.sub, day), Math.floor(now / 1000), expires]);
  if (!Array.isArray(result) || result.length !== 3 || !["GRANTED", "CLAIMED", "UNUSED"].includes(result[0]) ||
      result.slice(1).some(value => typeof value !== "number" || !Number.isInteger(value) || value < 0)) unavailable();
  const [code, used, pending] = result as [string, number, number];
  if (code === "GRANTED" && counting()) {
    try {
      await send(["EVAL", SHARE_COUNT_SCRIPT, 2, ...usageKeys(now), USAGE_TTL_SECONDS, `${surface}:share_bonus`, "all:share_bonus"]);
    } catch { /* A missed count never takes the question back. */ }
  }
  return { bonus: code === "GRANTED" ? "granted" : code === "CLAIMED" ? "claimed" : "unused",
    remaining: Math.max(0, QUOTA_LIMIT - used - pending) };
}

/** Whether a share today would still give a question back (the count line's offer); undefined when unknown. */
export async function shareBonusOpen(identity: AskIdentity, now = Date.now(), send: Sender = redis): Promise<boolean | undefined> {
  if (identity.tier === "founding") return false;
  try {
    const result = await send(["EXISTS", bonusKeys(identity.sub, quotaDay(now).day)[2]]);
    return result === 0 ? true : result === 1 ? false : undefined;
  } catch { return undefined; }
}

/** One question of a conversation and its answer, as its page shows it. */
export type SharedTurn = { question: string; answer: ArchivedAnswer; intent: string; created_at: string };
/** A conversation's page: its first answered question, and the follow-ups answered after it (`turns`,
 * in the order asked; none for a single question). */
export type SharedAnswer = SharedTurn & { day: string; slug: string; turns: SharedTurn[] };
/** A follow-up's own address from before 2026-10-15: its conversation's page is where it went. */
export type MovedShare = { moved: { day: string; slug: string } };

function sharedTurn(question: string, raw: string, intent: string, created_at: string): SharedTurn | null {
  let answer: ArchivedAnswer;
  try { answer = archivedAnswer(JSON.parse(raw), true, "display"); } catch { return null; }
  if (answer.status !== "answered" || !question.trim()) return null;
  return { question: question.trim(), answer, intent, created_at };
}

/** The conversation behind an address, where it moved, or null when there is none. */
export function readShare(day: string, slug: string, options: { reader: boolean; now?: number; send?: Sender }) {
  return readPage(day, slug, options, false);
}

/** Check live on each render, without counting a reader or transferring a lone first answer twice. */
export async function readFollowUps(day: string, slug: string, send: Sender = redis): Promise<SharedTurn[]> {
  const page = await readPage(day, slug, { reader: false, send }, true);
  return page && !isMoved(page) ? page.turns : [];
}

async function readPage(day: string, slug: string, options: { reader: boolean; now?: number; send?: Sender }, followUpsOnly: boolean):
  Promise<SharedAnswer | MovedShare | null> {
  if (!SHARE_DAY.test(day) || !SHARE_SLUG.test(slug) || slug.length > 120) return null;
  const now = options.now ?? Date.now(), send = options.send ?? redis;
  const [dayKey, totalKey] = usageKeys(now);
  const result = await send(["EVAL", SHARE_PAGE_SCRIPT, 1, `${OPS_PREFIX}share:${day}:${slug}`,
    OPS_PREFIX, day, slug, options.reader && counting() ? 1 : 0, dayKey, totalKey, USAGE_TTL_SECONDS, SHARE_TURNS_MAX,
    ...(followUpsOnly ? ["followups"] : [])]);
  if (!Array.isArray(result) || typeof result[0] !== "string") unavailable();
  const values = result as string[];
  if (values.some(value => typeof value !== "string")) unavailable();
  if (values[0] === "MOVED") {
    if (values.length !== 3 || !SHARE_DAY.test(values[1]) || !SHARE_SLUG.test(values[2])) unavailable();
    return { moved: { day: values[1], slug: values[2] } };
  }
  if (values[0] !== "OK") return null;
  if (values.length < 5 || (values.length - 1) % 4 !== 0) unavailable();
  const first = sharedTurn(values[1], values[2], values[3], values[4]);
  if (!first) return null;
  const turns: SharedTurn[] = [];
  for (let i = 5; i < values.length; i += 4) {
    const turn = sharedTurn(values[i], values[i + 1], values[i + 2], values[i + 3]);
    if (turn) turns.push(turn);
  }
  return { day, slug, ...first, turns };
}
export const isMoved = (share: SharedAnswer | MovedShare | null): share is MovedShare => !!share && "moved" in share;

// KEYS: the list of shared records. ARGV: prefix, how many. Newest shared first: each shared record
// that is still there, with its address and when it was shared. A record deleted in Ops leaves the list;
// a follow-up's address from before 2026-10-15 is not listed (it moves to its conversation's page),
// nor is a question published on 别人在问什么 (its search page is www.lizheng.ai's, whose sitemap
// lists it; read from its record's public items since 2026-10-15, not from every public question).
export const SHARE_LIST_SCRIPT = `${CONVERSATION_HEAD_LUA}
local function published(prefix,id)
 for _,item in ipairs(redis.call('SMEMBERS',prefix..'discovery:source-items:'..id)) do
  if redis.call('ZSCORE',prefix..'discovery:published',item) then return true end
 end
 return false
end
local out={}
for _,id in ipairs(redis.call('ZREVRANGE',KEYS[1],0,tonumber(ARGV[2])-1)) do
 local row=redis.call('HMGET',ARGV[1]..'record:'..id,'share_slug','day','status','notice_version','shared_at','conversation_id')
 if not row[3] then
  redis.call('ZREM',KEYS[1],id)
 elseif row[1] and row[1]~='' and row[3]=='answered' and row[4]=='v4' and redis.call('EXISTS',ARGV[1]..'deleted:'..id)==0
   and (conversation_head(ARGV[1],row[6]) or id)==id and not published(ARGV[1],id) then
  out[#out+1]={row[2],row[1],row[5] or ''}
 end
end
return out`;

export type ShareListing = { day: string; slug: string; shared_at: string };

/** Shared pages, newest first, for the sitemap: every one not published on 别人在问什么 goes to search engines. */
export async function listShares(limit = 1000, send: Sender = redis): Promise<ShareListing[]> {
  const result = await send(["EVAL", SHARE_LIST_SCRIPT, 1, SHARES_KEY, OPS_PREFIX, limit]);
  if (!Array.isArray(result)) unavailable();
  const out: ShareListing[] = [];
  for (const row of result as unknown[]) {
    if (!Array.isArray(row) || row.length !== 3 || row.some(value => typeof value !== "string")) unavailable();
    const [day, slug, shared_at] = row as string[];
    if (SHARE_DAY.test(day) && SHARE_SLUG.test(slug)) out.push({ day, slug, shared_at });
  }
  return out;
}

/** Server only. Never send raw addresses, network identifiers or unsealed rows to Redis. */
import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";
import { authDigest, clientNetwork, redis } from "./ask-access.js";
import { sendMail, type Mail } from "./ask-db-watch.js";

const PREFIX = "independent:{waitlist-v1}:";
const ROWS = PREFIX + "rows",
  BLOCKED = PREFIX + "suppressed",
  KEY_ID = PREFIX + "key-id",
  MAILED = PREFIX + "milestone-mailed";
// The owner asked on 2026-12-21 to hear at these totals.
export const MILESTONES = [50, 100, 300];
export const WINDOW_SECONDS = 600;
const SOURCES = ["home", "video", "deck", "direct"] as const;
type Entry = {
  email: string;
  source: (typeof SOURCES)[number];
  submittedAt: string;
};

export function normalizeEmail(value: unknown): string | null {
  if (typeof value !== "string" || /[\x00-\x1f\x7f]/.test(value)) return null;
  const email = value.trim().toLowerCase();
  const [local, domain, extra] = email.split("@");
  if (
    email.length > 254 ||
    !local ||
    local.length > 64 ||
    !domain ||
    extra !== undefined ||
    !/^[a-z0-9!#$%&'*+/=?^_\x60{|}~.-]+$/.test(local) ||
    local.startsWith(".") ||
    local.endsWith(".") ||
    local.includes("..") ||
    !domain.includes(".") ||
    !domain
      .split(".")
      .every(part => /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(part))
  )
    return null;
  return email;
}

export function parseSignup(
  raw: unknown
): Pick<Entry, "email" | "source"> | null {
  if (
    !raw ||
    typeof raw !== "object" ||
    Object.keys(raw).length !== 3 ||
    !("website" in raw) ||
    raw.website !== "" ||
    !("email" in raw) ||
    !("source" in raw)
  )
    return null;
  const email = normalizeEmail(raw.email);
  const source = SOURCES.find(item => item === raw.source);
  return email && source ? { email, source } : null;
}

const rowId = (email: string) => authDigest(PREFIX + "email:" + email);
const keyId = () => authDigest(PREFIX + "key-fingerprint");
const encryptionKey = async () =>
  Buffer.from(await authDigest(PREFIX + "aes-256-gcm"), "base64url");

async function seal(id: string, entry: Entry) {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", await encryptionKey(), iv);
  cipher.setAAD(Buffer.from(ROWS + ":" + id));
  const data = Buffer.concat([
    cipher.update(JSON.stringify(entry)),
    cipher.final(),
  ]);
  return Buffer.concat([iv, cipher.getAuthTag(), data]).toString("base64url");
}

async function unseal(id: string, value: unknown): Promise<Entry> {
  if (typeof value !== "string" || !/^[a-zA-Z0-9_-]{40,1024}$/.test(value))
    throw new Error("invalid row");
  const bytes = Buffer.from(value, "base64url");
  const decipher = createDecipheriv(
    "aes-256-gcm",
    await encryptionKey(),
    bytes.subarray(0, 12)
  );
  decipher.setAAD(Buffer.from(ROWS + ":" + id));
  decipher.setAuthTag(bytes.subarray(12, 28));
  const entry = JSON.parse(
    Buffer.concat([
      decipher.update(bytes.subarray(28)),
      decipher.final(),
    ]).toString()
  );
  if (
    !entry.email ||
    normalizeEmail(entry.email) !== entry.email ||
    (await rowId(entry.email)) !== id ||
    !SOURCES.includes(entry.source) ||
    new Date(entry.submittedAt).toISOString() !== entry.submittedAt
  )
    throw new Error("invalid row");
  return {
    email: entry.email,
    source: entry.source,
    submittedAt: entry.submittedAt,
  };
}

// Count duplicates identically. A changed root secret must not silently fork the list or defeat opt-outs.
export const SIGNUP_SCRIPT = `
local marker = redis.call('GET', KEYS[5])
if marker and marker ~= ARGV[6] then return -1 end
for i = 3, 4 do
  local n = redis.call('INCR', KEYS[i])
  if n == 1 then redis.call('EXPIRE', KEYS[i], ARGV[5]) end
  if n > tonumber(ARGV[i]) then return 0 end
end
if not marker then redis.call('SET', KEYS[5], ARGV[6]) end
if redis.call('SISMEMBER', KEYS[2], ARGV[1]) == 0 then
  redis.call('HSETNX', KEYS[1], ARGV[1], ARGV[2])
end
return 1
`;

export async function signup(
  input: Pick<Entry, "email" | "source">,
  request: Request,
  now = Date.now()
) {
  const slot = Math.floor(now / (WINDOW_SECONDS * 1000));
  const network = await authDigest(
    PREFIX + "network:" + slot + ":" + clientNetwork(request)
  );
  const id = await rowId(input.email);
  const sealed = await seal(id, {
    ...input,
    submittedAt: new Date(now).toISOString(),
  });
  const result = await redis([
    "EVAL",
    SIGNUP_SCRIPT,
    5,
    ROWS,
    BLOCKED,
    PREFIX + "rate:" + network,
    PREFIX + "global:" + slot,
    KEY_ID,
    id,
    sealed,
    20,
    2000,
    WINDOW_SECONDS * 2,
    await keyId(),
  ]);
  if (result !== 0 && result !== 1) throw new Error("storage unavailable");
  return result === 1;
}

// Operator-only operations. No HTTP route exposes reads or removals.
async function sizeOf(command: "HLEN" | "SCARD", key: string) {
  const size = await redis([command, key]);
  if (typeof size !== "number" || !Number.isSafeInteger(size) || size < 0)
    throw new Error("invalid count");
  return size;
}

export const countEntries = () => sizeOf("HLEN", ROWS);

/** A total only, never an address. The first one says the alerts are on and what the total is now. */
export function milestoneMail(count: number, reached: number, first: boolean): Mail {
  const next = MILESTONES.find(step => step > count);
  const rest = next ? `下一封在满${next}人时发。` : "设定的几个人数都到了，之后不再提醒。";
  const list = "看人数、下载名单：https://www.lizheng.ai/ops/independent";
  return first
    ? {
        key: "independent-milestone:start",
        subject: `自媒体挑战：现在${count}人登记，人数提醒已开启`,
        text: `现在有${count}个邮箱登记了自媒体挑战。满50、100、300人时，会各发一封邮件给你。${rest}\n\n${list}\n\n这封是开启时的确认，不用回复。`,
      }
    : {
        key: `independent-milestone:${reached}`,
        subject: `自媒体挑战满${reached}人登记了`,
        text: `自媒体挑战的登记满${reached}人了，现在是${count}人。${rest}\n\n${list}`,
      };
}

/**
 * Runs after a signup is stored. Mailed first, then marked: if mail fails, the next signup tries
 * again. The mark only rises, so cancellations never repeat a mail, and Resend drops a second mail
 * with the same key when two signups cross a total together.
 */
export async function mailMilestone(mail = sendMail) {
  const seen = await redis(["GET", MAILED]);
  const count = await countEntries();
  const reached = MILESTONES.filter(step => step <= count).at(-1) ?? 0;
  if (seen !== null && reached <= Number(seen)) return false;
  await mail(milestoneMail(count, reached, seen === null));
  await redis(["SET", MAILED, reached]);
  return true;
}

export async function readEntries() {
  // A concurrent opt-out and signup can leave HLEN unchanged. Suppression is append-only.
  const optOuts = await sizeOf("SCARD", BLOCKED);
  const entries = new Map<string, Entry>();
  let cursor = "0";
  do {
    const page = await redis(["HSCAN", ROWS, cursor, "COUNT", 100]);
    if (
      !Array.isArray(page) ||
      typeof page[0] !== "string" ||
      !/^\d+$/.test(page[0]) ||
      !Array.isArray(page[1]) ||
      page[1].length % 2
    )
      throw new Error("invalid page");
    cursor = page[0];
    for (let i = 0; i < page[1].length; i += 2) {
      const id = page[1][i];
      entries.set(id, await unseal(id, page[1][i + 1]));
    }
  } while (cursor !== "0");
  if (
    entries.size !== (await countEntries()) ||
    optOuts !== (await sizeOf("SCARD", BLOCKED))
  )
    throw new Error("list changed during export");
  return [...entries.values()].sort((a, b) =>
    a.submittedAt.localeCompare(b.submittedAt)
  );
}

export const REMOVE_SCRIPT = `
if redis.call('HGET', KEYS[1], ARGV[1]) ~= ARGV[2] then return 0 end
if ARGV[3] == 'suppress' then redis.call('SADD', KEYS[2], ARGV[1]) end
return redis.call('HDEL', KEYS[1], ARGV[1])
`;

export async function manageEntry(
  action: "check-test" | "remove-test" | "suppress",
  address: string
) {
  const email = normalizeEmail(address);
  if (
    !email ||
    (action !== "suppress" &&
      !/^independent-test-[0-9a-f]{32}@example\.com$/.test(email))
  )
    throw new Error("invalid target");
  const id = await rowId(email);
  const sealed = await redis(["HGET", ROWS, id]);
  if (typeof sealed !== "string" || (await unseal(id, sealed)).email !== email)
    throw new Error("missing entry");
  if (action === "check-test") return;
  if (
    (await redis([
      "EVAL",
      REMOVE_SCRIPT,
      2,
      ROWS,
      BLOCKED,
      id,
      sealed,
      action,
    ])) !== 1
  )
    throw new Error("record changed");
}

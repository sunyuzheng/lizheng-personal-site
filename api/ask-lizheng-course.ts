import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import type { IncomingMessage, ServerResponse } from "node:http";
import { get } from "@vercel/blob";

// Only the configured revision, never a caller-supplied Blob path or token.
const HASH = /^[a-f0-9]{64}$/;
const PART_BYTES = 2 * 1024 * 1024;
const MAX_PARTS = 16;
const MAX_REQUEST = 67; // revision + "/" + at most two digits

function reject(): never { throw new Error("unavailable"); }

async function input(req: IncomingMessage): Promise<Buffer> {
  if (req.headers["content-type"] !== "application/octet-stream") reject();
  const length = req.headers["content-length"];
  if (length !== undefined && (!/^\d+$/.test(length) || Number(length) > MAX_REQUEST)) reject();
  const parsed = (req as IncomingMessage & { body?: unknown }).body;
  if (parsed !== undefined && !Buffer.isBuffer(parsed) && typeof parsed !== "string") reject();
  const chunks: Buffer[] = [];
  let size = 0;
  // Vercel may already have read the binary body. Otherwise bound the stream too.
  for await (const chunk of parsed === undefined ? req : [parsed]) {
    const bytes = Buffer.from(chunk);
    size += bytes.length;
    if (size > MAX_REQUEST) reject();
    chunks.push(bytes);
  }
  if (length !== undefined && size !== Number(length)) reject();
  return Buffer.concat(chunks);
}

function authorized(proof: unknown, body: Buffer, secret: string): boolean {
  const match = typeof proof === "string" && /^v1\.([1-9]\d{0,11})\.([a-f0-9]{64})$/.exec(proof);
  if (!match) return false;
  const left = Number(match[1]) - Math.floor(Date.now() / 1000);
  if (left <= 0 || left > 60) return false;
  const hash = createHash("sha256").update(body).digest("hex");
  const expected = createHmac("sha256", secret).update(`ask-course:v1:${match[1]}:${hash}`).digest();
  return timingSafeEqual(expected, Buffer.from(match[2], "hex"));
}

async function readBlob(path: string, token: string, limit: number): Promise<Buffer> {
  const blob = await get(path, { access: "private", token, useCache: false, headers: { "accept-encoding": "identity" }, abortSignal: AbortSignal.timeout(10_000) });
  if (blob?.statusCode !== 200 || !blob.stream || blob.blob.size > limit) reject();
  const reader = blob.stream.getReader();
  let size = 0;
  const chunks: Buffer[] = [];
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > limit) reject();
      chunks.push(Buffer.from(value));
    }
  } finally { await reader.cancel().catch(() => {}); }
  if (!size || size !== blob.blob.size) reject();
  return Buffer.concat(chunks);
}

function validateManifest(bytes: Buffer, revision: string) {
  const value = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes));
  if (!value || Object.keys(value).sort().join() !== "bytes,parts,revision,version" ||
      value.version !== 1 || value.revision !== revision || !Number.isSafeInteger(value.bytes) ||
      value.bytes < 1 || value.bytes > MAX_PARTS * PART_BYTES || !Array.isArray(value.parts) ||
      value.parts.length !== Math.ceil(value.bytes / PART_BYTES) ||
      !value.parts.every((hash: unknown) => typeof hash === "string" && HASH.test(hash))) reject();
}

export default async function handler(req: IncomingMessage, res: ServerResponse) {
  res.setHeader("Cache-Control", "private, no-store");
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Robots-Tag", "noindex, nofollow, noarchive");
  try {
    const token = process.env.ASK_COURSE_READ_WRITE_TOKEN;
    const revision = process.env.ASK_COURSE_REVISION;
    const secret = process.env.ASK_COURSE_READ_SECRET;
    if (req.method !== "POST" || !token?.trim() || !revision || !HASH.test(revision) ||
        !secret || !/^[a-fA-F0-9]{64}$/.test(secret)) reject();
    const body = await input(req);
    if (!authorized(req.headers["x-ask-course-proof"], body, secret)) reject();
    // latin1 preserves all eight bits, unlike Buffer's "ascii" decoder.
    const key = body.toString("latin1");
    const manifest = key === "manifest";
    const part = /^([a-f0-9]{64})\/(0|[1-9]|1[0-5])$/.exec(key);
    if (!manifest && part?.[1] !== revision) reject();
    const name = manifest ? "manifest.json" : `${part![2]}.bin`;
    const bytes = await readBlob(`courses/${revision}/${name}`, token, manifest ? 4096 : PART_BYTES);
    if (manifest) validateManifest(bytes, revision);
    res.statusCode = 200;
    res.setHeader("Content-Type", manifest ? "application/json" : "application/octet-stream");
    res.end(bytes);
  } catch {
    // Invalid proofs, disabled deployments, missing objects and Blob errors reveal nothing.
    res.statusCode = 404;
    res.end();
  }
}

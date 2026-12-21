import type { IncomingMessage, ServerResponse } from "node:http";
import { waitUntil } from "@vercel/functions";
import {
  mailMilestone,
  manageEntry,
  parseSignup,
  signup,
  WINDOW_SECONDS,
} from "../shared/independent-storage.js";

export const config = { api: { bodyParser: false } };
const ORIGIN = "https://www.lizheng.ai";
const MAX_BYTES = 2048;

async function input(req: IncomingMessage) {
  const length = req.headers["content-length"];
  if (
    length !== undefined &&
    (!/^\d+$/.test(length) || Number(length) > MAX_BYTES)
  )
    return null;
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    let raw = (req as IncomingMessage & { body?: unknown }).body;
    if (raw === undefined) {
      timer = setTimeout(() => req.destroy(), 3000);
      let size = 0;
      const chunks: Buffer[] = [];
      for await (const chunk of req) {
        const bytes = Buffer.from(chunk);
        size += bytes.length;
        if (size > MAX_BYTES) return null;
        chunks.push(bytes);
      }
      raw = Buffer.concat(chunks);
    }
    if (Buffer.isBuffer(raw))
      raw = new TextDecoder("utf8", { fatal: true }).decode(raw);
    if (
      Buffer.byteLength(typeof raw === "string" ? raw : JSON.stringify(raw)) >
      MAX_BYTES
    )
      return null;
    return parseSignup(typeof raw === "string" ? JSON.parse(raw) : raw);
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export default async function handler(
  req: IncomingMessage,
  res: ServerResponse
) {
  res.setHeader("Cache-Control", "no-store, no-transform");
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("X-Robots-Tag", "noindex, nofollow, noarchive");
  res.setHeader("Cross-Origin-Resource-Policy", "same-origin");
  res.setHeader("X-Content-Type-Options", "nosniff");
  const reply = (status: number) => {
    res.statusCode = status;
    res.end(JSON.stringify({ ok: status === 200 }));
  };

  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return reply(405);
  }
  const site = req.headers["sec-fetch-site"];
  if (
    process.env.VERCEL_ENV !== "production" ||
    req.headers.host !== "www.lizheng.ai" ||
    req.headers.origin !== ORIGIN ||
    (site !== undefined && site !== "same-origin")
  )
    return reply(403);
  if (
    req.url !== "/api/independent" ||
    req.headers["content-type"]?.split(";")[0].trim().toLowerCase() !==
      "application/json"
  )
    return reply(400);
  const data = await input(req);
  if (!data) return reply(400);
  try {
    const headers = new Headers();
    for (const name of ["x-vercel-forwarded-for", "x-forwarded-for"]) {
      const value = req.headers[name];
      if (typeof value === "string") headers.set(name, value);
    }
    if (!(await signup(data, new Request(ORIGIN, { headers })))) {
      res.setHeader("Retry-After", String(WINDOW_SECONDS));
      return reply(429);
    }
    // A smoke test can read back and delete only its random reserved example.com address.
    const test = /^independent-test-[0-9a-f]{32}@example\.com$/.test(data.email);
    const roundtrip =
      test && req.headers["x-independent-check"] === "roundtrip";
    if (roundtrip) {
      await manageEntry("remove-test", data.email);
      res.setHeader("X-Independent-Check", "verified-and-removed");
    }
    // The owner's alert runs after the reply and can never fail or slow a signup. A test address
    // still in the list would count, so only its removal checks the total.
    if (!test || roundtrip)
      waitUntil(
        mailMilestone().catch(() =>
          console.error("independent_milestone_mail_failed")
        )
      );
    return reply(200);
  } catch {
    return reply(503);
  }
}

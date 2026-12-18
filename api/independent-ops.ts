import type { IncomingMessage, ServerResponse } from "node:http";
import { verifiedSessionEmail } from "../shared/ask-access.js";
import {
  countEntries,
  manageEntry,
  readEntries,
} from "../shared/independent-storage.js";

const ORIGIN = "https://www.lizheng.ai";
const PATH = "/ops/independent";
const login = "/api/ask-lizheng/auth/login?return=" + PATH;

// This page has no client bundle, external assets, tracking, or list in its HTML.
// Only a same-origin POST from the single verified owner can return personal data.
export default async function handler(
  req: IncomingMessage,
  res: ServerResponse
) {
  res.setHeader("Cache-Control", "private, no-store, no-transform");
  res.setHeader("X-Robots-Tag", "noindex, nofollow, noarchive");
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Frame-Options", "DENY");
  res.setHeader("Referrer-Policy", "same-origin");
  res.setHeader(
    "Content-Security-Policy",
    "default-src 'none'; frame-ancestors 'none'; form-action 'self'; style-src 'unsafe-inline'; base-uri 'none'"
  );
  res.setHeader("Content-Type", "text/html; charset=utf-8");
  const render = (code: number, content: string) => {
    res.statusCode = code;
    res.end(`<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>自媒体挑战 · 名单管理</title>
<style>body{max-width:38rem;margin:8vh auto;background:#fcfbf7;color:#102f20;font:17px/1.8 system-ui;padding:24px}h1{font:700 30px serif}form{border-top:1px solid #dedbcd;padding:22px 0}input,button,a{display:inline-block;font-size:16px;padding:12px;border-radius:6px;box-sizing:border-box}a,button{background:#0f3d23;color:white;border:none;cursor:pointer;text-decoration:none}input[type=email]{width:100%;border:1px solid #bbb}label{display:block;margin:14px 0}</style><h1>自媒体挑战 · 名单管理</h1>${content}</html>`);
  };
  const owner = process.env.INDEPENDENT_OWNER_EMAIL?.trim().toLowerCase();
  if (
    !owner ||
    process.env.VERCEL_ENV !== "production" ||
    req.headers.host !== "www.lizheng.ai"
  )
    return render(404, "页面不可用。");
  const post = req.method === "POST";
  if (!post && req.method !== "GET") return render(405, "请求方式有误。");
  if (
    post &&
    (req.headers.origin !== ORIGIN ||
      (req.headers["sec-fetch-site"] &&
        req.headers["sec-fetch-site"] !== "same-origin") ||
      req.headers["content-type"]?.split(";")[0] !==
        "application/x-www-form-urlencoded")
  )
    return render(403, "请从管理页操作。");
  try {
    const session = await verifiedSessionEmail(
      new Request(ORIGIN + PATH, {
        headers: { cookie: req.headers.cookie || "" },
      })
    );
    if (!session)
      return render(
        401,
        `<p>仅限指定管理账号。</p><a href="${login}">登录后继续</a>`
      );
    if (session.email.trim().toLowerCase() !== owner)
      return render(403, "此账号无权管理名单。");
    if (post) {
      const body = (req as IncomingMessage & { body?: Record<string, unknown> })
        .body;
      if (body?.action === "download") {
        const entries = await readEntries();
        res.setHeader("Content-Type", "application/json; charset=utf-8");
        res.setHeader(
          "Content-Disposition",
          'attachment; filename="independent-waitlist.json"'
        );
        res.statusCode = 200;
        return res.end(JSON.stringify(entries, null, 2));
      }
      if (
        body?.action !== "cancel" ||
        body.confirm !== "yes" ||
        typeof body.address !== "string"
      )
        return render(400, "请核对邮箱和取消请求。");
      await manageEntry("suppress", body.address);
      return render(
        200,
        `<p>已取消该邮箱的通知并移除登记资料。</p><a href="${PATH}">返回名单管理</a>`
      );
    }
    const count = await countEntries();
    return render(
      200,
      `<p>已有<strong>${count}</strong>个邮箱登记。仅供这次挑战的报名通知使用。</p>
<form method="post" action="${PATH}"><button name="action" value="download">下载名单（JSON）</button><p>包含邮箱、登记时间和来源。保存在私人位置，发通知前重新下载，避免包含已取消的邮箱。</p></form>
<form method="post" action="${PATH}"><h2>处理取消请求</h2><label>对方登记的邮箱<input name="address" type="email" required maxlength="254" autocomplete="off"></label><label><input type="checkbox" name="confirm" value="yes" required> 已核实本人请求，并确认删除该登记、防止再次加入。</label><button name="action" value="cancel">取消该邮箱的通知</button></form>`
    );
  } catch {
    return render(
      503,
      `<p>操作未能完成。请核实邮箱是否在名单中，或稍后重试。</p><a href="${PATH}">返回</a>`
    );
  }
}

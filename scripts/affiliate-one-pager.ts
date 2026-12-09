/**
 * The one page a partner is sent with their discount code, and the share image of
 * www.lizheng.ai/collab/affiliate. Both are written from shared/affiliate.ts, so the page, the
 * PDF and the image state the same terms in the same words.
 *
 *   pnpm exec tsx scripts/affiliate-one-pager.ts
 *       client/public/collab/affiliate-one-pager-zh.pdf   the page anyone can download
 *       client/public/og/affiliate.jpg                    the share image, 1200×630
 *
 *   pnpm exec tsx scripts/affiliate-one-pager.ts --code=MYSHOW --trial=myshow --guest --out=/path/file.pdf
 *       one partner's copy: their code printed on it, and a QR code that opens the page with
 *       their code filled into every passage. --trial is the name of their 30-day invitation
 *       page; --guest says Yuzheng has been on their show. A partner's copy is never written
 *       into client/public: --out is required.
 *
 * Playwright is not a dependency of the site: the module comes from PLAYWRIGHT_MODULE and the
 * browser from PLAYWRIGHT_CHROME, as in scripts/wall-og.ts.
 */
import fs from "node:fs";
import { createRequire } from "node:module";
import os from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";
import qrcode from "qrcode-generator";
import sharp from "sharp";
import {
  AFFILIATE_LEDE,
  AFFILIATE_STEPS,
  AFFILIATE_TERMS,
  AUDIENCE_GETS,
  PARTNER_GETS,
  RULES_SHORT,
  WHY_A_CODE_SHORT,
  kitLink,
  kitMention,
  normalizeCode,
  normalizeTrial,
  percent,
  spokenSeconds,
} from "../shared/affiliate.ts";
import { AFFILIATE_PAGE_META } from "../shared/collab-meta.ts";

const ROOT = path.resolve(import.meta.dirname, "..");
const PUBLIC_PDF = path.join(
  ROOT,
  "client/public/collab/affiliate-one-pager-zh.pdf"
);
const PUBLIC_OG = path.join(ROOT, "client/public/og/affiliate.jpg");
const SHORT_ADDRESS = "lizheng.ai/affiliate";
const SHORT_URL = "https://www.lizheng.ai/affiliate";
const EMAIL = "yz@superlinear.academy";

const arg = (name: string) =>
  process.argv
    .find(value => value.startsWith(`--${name}=`))
    ?.slice(name.length + 3);
const flag = (name: string) => process.argv.includes(`--${name}`);

const code = normalizeCode(arg("code"));
const trial = normalizeTrial(arg("trial"));
const hosted = flag("guest");
const out = arg("out");

if (arg("code") && !code) {
  throw new Error(
    `--code must be letters and digits only (got ${arg("code")})`
  );
}
if (arg("trial") && !trial) {
  throw new Error(
    `--trial must be the name of an invitation page (got ${arg("trial")})`
  );
}
if (code && !out) {
  throw new Error(
    "A partner's copy needs --out=<file.pdf>; it is not written into client/public."
  );
}

const share = percent(AFFILIATE_TERMS.partnerShare);
const [year, month] = (AFFILIATE_PAGE_META.lastModified ?? "")
  .split("-")
  .map(Number);
const edition = `${year}年${month}月`;
const kitUrl = kitLink(AFFILIATE_PAGE_META.canonical, { code, trial, hosted });
const mention = kitMention({ code, trial, hosted });

const escapeHtml = (text: string) =>
  text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/** Lines may break only after a phrase, so no line ends inside a word or begins with one character. */
const phrases = (text: string, after = /([，。；])/) =>
  text
    .split(after)
    .reduce<string[]>((parts, piece, index) => {
      if (index % 2 === 1) parts[parts.length - 1] += piece;
      else if (piece) parts.push(piece);
      return parts;
    }, [])
    .map(part => `<span class="ph">${escapeHtml(part)}</span>`)
    .join("");

// A partner's copy comes with the code already made, so its first step is not "ask for one".
// The invitation address may break after its slash, and nowhere else.
const steps = AFFILIATE_STEPS.map((item, index) =>
  index === 0 && code
    ? {
        step: item.step,
        title: "码已经开好",
        html: trial
          ? `<span class="ph">听众的30天体验链接：</span><span class="ph">${escapeHtml(trial.replace("https://", "").replace(/\/$/, "")).replace(/\//g, "/<wbr>")}</span>`
          : phrases("就是上面这个。听众的30天体验链接，开好后发给你。"),
      }
    : { step: item.step, title: item.title, html: phrases(item.brief) }
);

const fontCss = (file: string) =>
  `<link rel="stylesheet" href="${pathToFileURL(path.join(ROOT, "node_modules", file)).href}">`;
const FONTS = [
  "@fontsource/noto-serif-sc/700.css",
  "@fontsource/noto-serif-sc/900.css",
  "@fontsource-variable/source-serif-4/opsz.css",
]
  .map(fontCss)
  .join("\n");

function qrSvg(url: string) {
  const qr = qrcode(0, "M");
  qr.addData(url);
  qr.make();
  return qr.createSvgTag({ cellSize: 4, margin: 0, scalable: true });
}

const TOKENS = `
  :root {
    --ink: #121613; --ink-2: #343a35; --muted: #6c7069;
    --line: #e2ddd1; --line-2: #d6d0c2; --paper: #fcfbf7;
    --forest: #0f3d23; --on: #f8f1e4;
    --on-2: rgb(248 241 228 / 0.78); --on-3: rgb(248 241 228 / 0.56);
    --forest-line: rgb(248 241 228 / 0.2);
    --serif: "Noto Serif SC", "Songti SC", serif;
    --num: "Source Serif 4 Variable", "Source Serif 4", Georgia, "Noto Serif SC", serif;
    --sans: "PingFang SC", "Hiragino Sans GB", sans-serif;
  }
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { font-family: var(--sans); color: var(--ink); -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  .ph { display: inline-block; }
`;

/* A4, one page. The forest band is the arrangement and the code; under it, on paper, what each
   side gets, the three steps, one line a host can say today, and where the rest is. Type is set
   large for a sheet of this size because most partners open it on a phone. */
const pdfHtml = `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<title>超线性学院推荐合作说明</title>
${FONTS}
<style>
  @page { size: A4; margin: 0; }
  ${TOKENS}
  html, body { width: 210mm; height: 297mm; }
  body { display: flex; flex-direction: column; overflow: hidden; background: var(--paper); font-size: 10.5pt; line-height: 1.7; }

  .top { padding: 10.5mm 16mm 9.5mm; background: var(--forest); color: var(--on); }
  .kicker { font-size: 9pt; letter-spacing: 0.1em; color: var(--on-3); }
  .top-grid { display: grid; grid-template-columns: minmax(0, 1.34fr) minmax(0, 0.66fr); gap: 13mm; align-items: end; margin-top: 5mm; }
  h1 { font-family: var(--serif); font-size: 30pt; font-weight: 900; line-height: 1.24; letter-spacing: 0.02em; }
  h1 span { display: block; white-space: nowrap; }
  .lede { margin-top: 4mm; font-size: 10.5pt; line-height: 1.78; color: var(--on-2); }
  .code { padding-top: 3.5mm; border-top: 1px solid var(--forest-line); }
  .code .t { font-size: 9pt; letter-spacing: 0.04em; color: var(--on-3); }
  .code .c { margin-top: 0.5mm; font-family: var(--num); font-size: 27pt; font-weight: 600; line-height: 1.25; letter-spacing: 0.06em; white-space: nowrap; }
  .code dl { margin-top: 2.5mm; border-top: 1px solid var(--forest-line); }
  .code dl > div { display: flex; align-items: baseline; justify-content: space-between; gap: 3mm; padding: 1.9mm 0; border-bottom: 1px solid var(--forest-line); }
  .code dt { font-size: 9.5pt; color: var(--on-2); }
  .code dd { font-family: var(--serif); font-size: 12.5pt; font-weight: 700; white-space: nowrap; }
  .code .note { margin-top: 2mm; font-size: 8.5pt; line-height: 1.5; color: var(--on-3); }

  .body { display: flex; flex: 1; flex-direction: column; padding: 7mm 16mm 0; }
  .lab { font-size: 9pt; font-weight: 600; letter-spacing: 0.08em; color: var(--ink-2); }
  section + section { margin-top: 5.6mm; }

  .sides { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); grid-template-rows: repeat(4, auto); grid-auto-flow: column; }
  .sides > * { padding-right: 7mm; }
  .sides > :nth-child(n + 5) { padding-right: 0; padding-left: 7mm; border-left: 1px solid var(--line); }
  .sides .lab { padding-bottom: 2.2mm; }
  .sides .it { padding-top: 2.4mm; padding-bottom: 2.6mm; border-top: 1px solid var(--line-2); }
  .sides > .it:nth-child(2), .sides > .it:nth-child(6) { border-top-color: var(--ink); }
  .name { font-family: var(--serif); font-size: 13pt; font-weight: 700; line-height: 1.45; letter-spacing: 0.01em; }
  .detail { font-size: 9.6pt; line-height: 1.62; color: var(--ink-2); }

  /* Three columns of equal text width: the outer two have one inner margin, the middle one two. */
  .steps { --w: calc((100% - 24mm) / 3); display: grid; grid-template-columns: calc(var(--w) + 6mm) calc(var(--w) + 12mm) calc(var(--w) + 6mm); margin-top: 2.2mm; border-top: 1px solid var(--ink); }
  .steps > div { padding: 2.6mm 6mm 0 0; }
  .steps > div + div { padding-left: 6mm; border-left: 1px solid var(--line); }
  .steps > div:last-child { padding-right: 0; }
  .steps .n { font-size: 8.5pt; letter-spacing: 0.04em; color: var(--muted); }

  .say { margin-top: 2.2mm; padding: 0.4mm 0 0.4mm 5mm; border-left: 1px solid var(--ink); font-size: 10.2pt; line-height: 1.72; }

  .notes { display: grid; grid-template-columns: auto minmax(0, 1fr); gap: 1.4mm 5mm; font-size: 9.2pt; line-height: 1.6; }
  .notes dt { color: var(--muted); white-space: nowrap; }
  .notes dd { color: var(--ink-2); }

  .foot { display: grid; grid-template-columns: 20mm minmax(0, 1fr) auto; gap: 6mm; align-items: center; margin-top: auto; padding: 4.2mm 0 7.5mm; border-top: 1px solid var(--ink); }
  .foot svg { display: block; width: 20mm; height: 20mm; }
  .foot .where { display: grid; grid-template-columns: auto minmax(0, 1fr); gap: 0.6mm 5mm; align-items: baseline; font-size: 9.2pt; color: var(--muted); }
  .foot .where a { font-family: var(--num); font-size: 13pt; font-weight: 600; color: var(--ink); text-decoration: none; }
  .foot .where a.mail { font-size: 11pt; }
  .foot .ed { align-self: end; font-size: 8.5pt; line-height: 1.6; color: var(--muted); text-align: right; }
</style>
</head>
<body>
  <div class="top">
    <div class="kicker">超线性学院 · 推荐合作说明</div>
    <div class="top-grid">
      <div>
        <h1><span>一个折扣码：</span><span>听众九折，你拿${share}</span></h1>
        <p class="lede">${phrases(AFFILIATE_LEDE)}</p>
      </div>
      <div class="code">
        <div class="t">${code ? "你的折扣码" : "折扣码长这样"}</div>
        <div class="c">${code || "MYSHOW"}</div>
        <dl>
          <div><dt>听众结账时填它</dt><dd>九折</dd></div>
          <div><dt>我们按它每月结算</dt><dd>你拿${share}</dd></div>
        </dl>
        <div class="note">${code ? "扫下面的二维码，文案里已经填好了它。" : "示例。一般就用节目或账号的名字。"}</div>
      </div>
    </div>
  </div>

  <div class="body">
    <section>
      <div class="sides">
        <div class="lab">你的听众</div>
        ${AUDIENCE_GETS.map(item => `<div class="it"><div class="name">${escapeHtml(item.name)}</div><div class="detail">${escapeHtml(item.brief)}</div></div>`).join("\n        ")}
        <div class="lab">你</div>
        ${PARTNER_GETS.map(item => `<div class="it"><div class="name">${escapeHtml(item.name)}</div><div class="detail">${escapeHtml(item.brief)}</div></div>`).join("\n        ")}
      </div>
    </section>

    <section>
      <div class="lab">你要做的只有三步</div>
      <div class="steps">
        ${steps.map(item => `<div><div class="n">${item.step}</div><div class="name">${escapeHtml(item.title)}</div><div class="detail">${item.html}</div></div>`).join("\n        ")}
      </div>
    </section>

    <section>
      <div class="lab">节目里可以直接说的一句（约${spokenSeconds(mention)}秒）</div>
      <p class="say">${phrases(mention, /(。)/)}</p>
    </section>

    <section>
      <dl class="notes">
        <dt>为什么是码</dt><dd>${escapeHtml(WHY_A_CODE_SHORT)}</dd>
        <dt>常问的规则</dt><dd>${escapeHtml(RULES_SHORT)}</dd>
      </dl>
    </section>

    <div class="foot">
      ${qrSvg(code ? kitUrl : SHORT_URL)}
      <div class="where">
        <span>简介里贴的一段、更多口播、可以说的事实、全部细则</span>
        <a href="${code ? kitUrl : SHORT_URL}">${SHORT_ADDRESS}</a>
        <span>要码，或者有问题</span>
        <a class="mail" href="mailto:${EMAIL}">${EMAIL}</a>
      </div>
      <div class="ed">超线性学院<br>${edition}</div>
    </div>
  </div>
</body>
</html>`;

/* The share image: the page's head, at the size a link preview shows it. */
const ogHtml = `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
${FONTS}
<style>
  ${TOKENS}
  html, body { width: 1200px; height: 630px; }
  body { display: grid; grid-template-columns: minmax(0, 1.36fr) minmax(0, 0.64fr); gap: 60px; align-items: center; padding: 0 76px; overflow: hidden; background: var(--forest); color: var(--on); }
  .kicker { font-size: 22px; letter-spacing: 0.1em; color: var(--on-3); }
  h1 { margin-top: 26px; font-family: var(--serif); font-size: 70px; font-weight: 900; line-height: 1.24; letter-spacing: 0.02em; }
  h1 span { display: block; white-space: nowrap; }
  .by { margin-top: 34px; font-size: 24px; color: var(--on-2); }
  .code { padding-top: 26px; border-top: 1px solid var(--forest-line); }
  .code .t { font-size: 20px; letter-spacing: 0.04em; color: var(--on-3); }
  .code .c { margin-top: 6px; font-family: var(--num); font-size: 62px; font-weight: 600; line-height: 1.2; letter-spacing: 0.06em; }
  .code dl { margin-top: 20px; border-top: 1px solid var(--forest-line); }
  .code dl > div { display: flex; align-items: baseline; justify-content: space-between; padding: 15px 0; border-bottom: 1px solid var(--forest-line); }
  .code dt { font-size: 21px; color: var(--on-2); }
  .code dd { font-family: var(--serif); font-size: 28px; font-weight: 700; }
</style>
</head>
<body>
  <div>
    <div class="kicker">推荐超线性学院</div>
    <h1><span>一个折扣码：</span><span>听众九折，你拿${share}</span></h1>
    <div class="by">课代表立正 · lizheng.ai</div>
  </div>
  <div class="code">
    <div class="t">折扣码长这样</div>
    <div class="c">MYSHOW</div>
    <dl>
      <div><dt>听众结账时填它</dt><dd>九折</dd></div>
      <div><dt>我们按它每月结算</dt><dd>你拿${share}</dd></div>
    </dl>
  </div>
</body>
</html>`;

const moduleDir =
  process.env.PLAYWRIGHT_MODULE ||
  "/Users/sunyuzheng/.npm/_npx/db89d7302a373f10/node_modules/playwright";
const { chromium } = createRequire(import.meta.url)(moduleDir);
const executablePath =
  process.env.PLAYWRIGHT_CHROME ||
  path.join(
    os.homedir(),
    "Library/Caches/ms-playwright/chromium-1243/chrome-mac-arm64",
    "Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing"
  );

// The pages are files, so the fonts (file: addresses in node_modules) may be read from them.
const work = fs.mkdtempSync(path.join(os.tmpdir(), "affiliate-one-pager-"));
const pdfFile = path.join(work, "one-pager.html");
const ogFile = path.join(work, "og.html");
fs.writeFileSync(pdfFile, pdfHtml, "utf-8");
fs.writeFileSync(ogFile, ogHtml, "utf-8");

const browser = await chromium.launch({ executablePath });
try {
  const page = await browser.newPage();
  await page.goto(pathToFileURL(pdfFile).href, { waitUntil: "networkidle" });
  await page.evaluate(() => document.fonts.ready);
  // A long code is set as large as still fits its column on one line. The face draws its letters
  // wider at small sizes (optical sizing), so one division is not enough: repeat until it fits.
  await page.evaluate(() => {
    const el = document.querySelector<HTMLElement>(".code .c");
    const column = el?.parentElement;
    if (!el || !column) return;
    for (
      let round = 0;
      round < 8 && el.scrollWidth > column.clientWidth;
      round += 1
    ) {
      const size = parseFloat(getComputedStyle(el).fontSize);
      el.style.fontSize = `${(size * column.clientWidth) / el.scrollWidth - 0.2}px`;
    }
  });
  // One page is the promise: fail rather than write a second sheet.
  const overflow = await page.evaluate(() => {
    const body = document.body;
    const foot = document.querySelector(".foot");
    const sideways = [...document.querySelectorAll(".top *, .body *")]
      .filter(
        el =>
          el.scrollWidth > el.clientWidth + 1 &&
          getComputedStyle(el).display !== "inline"
      )
      .map(
        el =>
          `${el.tagName.toLowerCase()}.${el.className} ${el.scrollWidth}>${el.clientWidth}`
      );
    return {
      sideways,
      spills: body.scrollHeight > body.clientHeight + 1,
      footBottom: foot ? Math.round(foot.getBoundingClientRect().bottom) : 0,
      bodyHeight: Math.round(body.getBoundingClientRect().height),
    };
  });
  if (
    overflow.spills ||
    overflow.sideways.length ||
    overflow.footBottom > overflow.bodyHeight
  ) {
    throw new Error(
      `The page no longer fits on one sheet: ${JSON.stringify(overflow)}`
    );
  }
  // Space left above the footer rule: too little and the next added word spills the page.
  const slack = await page.evaluate(() => {
    const foot = document.querySelector(".foot");
    const last = foot?.previousElementSibling;
    return foot && last
      ? Math.round(
          foot.getBoundingClientRect().top - last.getBoundingClientRect().bottom
        )
      : 0;
  });
  const target = out ? path.resolve(out) : PUBLIC_PDF;
  fs.mkdirSync(path.dirname(target), { recursive: true });
  await page.pdf({
    path: target,
    preferCSSPageSize: true,
    printBackground: true,
  });
  console.log(
    `✓ ${path.relative(process.cwd(), target)}${code ? `  (${code})` : ""}  空余${slack}px`
  );
  if (code) console.log(`  这位合作方的页面：${kitUrl}`);

  if (!code) {
    const og = await browser.newPage({
      viewport: { width: 1200, height: 630 },
      deviceScaleFactor: 2,
    });
    await og.goto(pathToFileURL(ogFile).href, { waitUntil: "networkidle" });
    await og.evaluate(() => document.fonts.ready);
    const shot = await og.screenshot({ type: "png" });
    await sharp(shot)
      .resize(1200, 630)
      .jpeg({ quality: 88, mozjpeg: true })
      .toFile(PUBLIC_OG);
    console.log(`✓ ${path.relative(process.cwd(), PUBLIC_OG)}`);
  }
} finally {
  await browser.close();
  fs.rmSync(work, { recursive: true, force: true });
}

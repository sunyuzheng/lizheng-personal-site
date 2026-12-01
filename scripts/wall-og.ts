/**
 * The share image of www.lizheng.ai/wall: client/public/wall-app/og.jpg,
 * 1200×630. It is the page's opening at rest: 做点真东西 with the members'
 * pictures inside the words, and the line beside them.
 *
 *   pnpm wall:og                     the live page: deployed code, today's data
 *   pnpm wall:og --base=<address>    another copy, e.g. a local `pnpm dev`
 *                                    at http://localhost:3000/wall-app/
 *
 * With reduced motion the pictures stand still, so the image changes only when
 * the page or the data does. Playwright is not a dependency of the site: the
 * module comes from PLAYWRIGHT_MODULE and the browser from PLAYWRIGHT_CHROME,
 * as in scripts/community-og.ts.
 */
import { createRequire } from "node:module";
import os from "node:os";
import path from "node:path";
import sharp from "sharp";

const OUT = path.resolve("client/public/wall-app/og.jpg");
// The page in a window of the image's own shape, shot at twice the size.
const WINDOW = { width: 1200, height: 630 };
const SCALE = 2;
// The corner link, the join button and the scroll hint are not part of the picture.
const HIDE = `.top, .down { visibility: hidden !important; }`;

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
const base =
  process.argv.find(arg => arg.startsWith("--base="))?.slice(7) ||
  "https://www.lizheng.ai/wall";

const browser = await chromium.launch({ executablePath });
try {
  const page = await browser.newPage({
    viewport: WINDOW,
    deviceScaleFactor: SCALE,
    reducedMotion: "reduce",
  });
  // Not a visit: keep it out of the page's analytics.
  await page.route("**/_vercel/**", (route: { abort(): Promise<void> }) =>
    route.abort()
  );
  await page.goto(base, { waitUntil: "networkidle" });
  await page.addStyleTag({ content: HIDE });
  await page.waitForSelector("body.ready", { timeout: 30000 });
  // The pictures inside the words arrive one by one; give them time, then let the fade-in finish.
  await page.waitForLoadState("networkidle");
  await page.waitForTimeout(2500);
  const shot = await page.screenshot({ type: "png" });
  await sharp(shot)
    .resize(WINDOW.width, WINDOW.height)
    .jpeg({ quality: 86, mozjpeg: true })
    .toFile(OUT);
  console.log(`Wrote ${path.relative(process.cwd(), OUT)}`);
} finally {
  await browser.close();
}

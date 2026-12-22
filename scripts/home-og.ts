/**
 * The share images of www.lizheng.ai: client/public/og/home-zh.jpg and home-en.jpg, 1200×630.
 * They are the first screen laid out for a card: who, the sentence at its largest, and the city
 * with Florence in its water. The words are the first screen's own (HOME_COPY). No number is
 * printed: the picture before this one still said 「150多位嘉宾」 when the page said 160.
 *
 *   pnpm home:og                     with the fonts and pictures of the live site
 *   pnpm home:og --base=<address>    of another copy, e.g. a local `pnpm dev`
 *
 * When the sentence, the roles or the portrait change, run it again and raise the ?v= in
 * shared/home-og.ts, or the apps go on showing the picture they already have.
 * Playwright is not a dependency of the site: the module comes from PLAYWRIGHT_MODULE and the
 * browser from PLAYWRIGHT_CHROME, as in scripts/community-og.ts.
 */
import { createRequire } from "node:module";
import os from "node:os";
import path from "node:path";
import sharp from "sharp";
import { HOME_COPY } from "../client/src/components/home/content";

const OUT = path.resolve("client/public/og");
const WIDTH = 1200;
const HEIGHT = 630;
// Shot at twice the size, for smooth lettering and lit windows.
const SCALE = 2;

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
const base = (
  process.argv.find(arg => arg.startsWith("--base="))?.slice(7) ||
  "https://www.lizheng.ai"
).replace(/\/$/, "");

const STYLE = `
* { box-sizing: border-box; margin: 0; }
html, body { width: ${WIDTH}px; height: ${HEIGHT}px; overflow: hidden; background: #05251f; }
.card { position: relative; width: ${WIDTH}px; height: ${HEIGHT}px; overflow: hidden; color: #fbf6e8;
  background: radial-gradient(ellipse at 62% 44%, #12382ecc, transparent 62%), #05251f; font-family: var(--lz-sans-zh); }
.card.en { font-family: var(--lz-sans-en); }
.card > * { position: absolute; }
/* The printed city, as low as the page draws it over the sentence; the waterline is at 522. */
.city { left: 0; top: 311px; width: 1200px; height: 338px; }
.florence { left: 0; top: 523px; width: 1200px; height: 106px; opacity: .92; }
.portrait { left: 64px; top: 36px; width: 124px; height: 124px; border-radius: 50%; object-fit: cover; box-shadow: 0 0 0 1px #edf6d333; }
.who { left: 214px; top: 40px; white-space: nowrap; }
.who b { font: 700 42px/1.2 var(--lz-serif-zh); }
.en .who b { font-family: var(--lz-serif-en); font-weight: 600; }
.who i { margin-left: 16px; font: 600 23px/1.2 var(--lz-serif-zh); color: #dbe5dc; }
.who p { margin-top: 9px; font-size: 22px; line-height: 1.5; color: #e6ede4; }
.who p + p { margin-top: 0; color: #b9cbbf; }
.en .who p { font-size: 19.6px; line-height: 1.6; }
h1 { left: 62px; top: 181px; font: 700 75px/1.27 var(--lz-serif-zh); white-space: nowrap; }
.en h1 { top: 186px; font: 600 67px/1.29 var(--lz-serif-en); letter-spacing: -.008em; }
h1 span { display: block; }
`;

const browser = await chromium.launch({ executablePath });
try {
  for (const lang of ["zh", "en"] as const) {
    const { hero } = HOME_COPY[lang];
    const name = lang === "zh" ? "孙煜征" : "Yuzheng Sun";
    const { first, second, third } = hero.guests;
    const guests =
      lang === "zh" ? first + second + third : `${first} ${second}${third}`;
    const page = await browser.newPage({
      viewport: { width: WIDTH, height: HEIGHT },
      deviceScaleFactor: SCALE,
      reducedMotion: "reduce",
    });
    // The page itself, for its fonts and font stacks; then the card in its place.
    await page.goto(lang === "zh" ? `${base}/` : `${base}/en`, {
      waitUntil: "load",
    });
    await page.setContent(
      `<!doctype html>${await page.evaluate(() => [...document.querySelectorAll('link[rel="stylesheet"], style')].map(sheet => sheet.outerHTML).join(""))}
<style>${STYLE}</style>
<div class="card ${lang}">
<img class="city" src="${base}/home/harbour.webp" alt="">
<img class="florence" src="${base}/home/florence.webp" alt="">
<img class="portrait" src="${base}/home/portrait-thinking.webp" alt="">
<div class="who"><b>${name}</b><i>课代表立正</i>
<p>${[hero.founder, hero.former, hero.degree].join(" · ")}</p>
<p>${guests}</p></div>
<h1>${hero.thesis.map(line => `<span>${line}</span>`).join("")}</h1>
</div>`,
      { waitUntil: "load" }
    );
    await page.evaluate(async () => {
      for (const element of document.querySelectorAll("h1, b, i, p")) {
        const style = getComputedStyle(element);
        await document.fonts.load(
          `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`,
          element.textContent ?? ""
        );
      }
      await document.fonts.ready;
      await Promise.all([...document.images].map(image => image.decode()));
    });
    const shot = await page.screenshot();
    await page.close();
    await sharp(shot)
      .resize(WIDTH, HEIGHT)
      .jpeg({ quality: 88, mozjpeg: true })
      .toFile(path.join(OUT, `home-${lang}.jpg`));
    console.log(`✅ home-${lang}.jpg`);
  }
} finally {
  await browser.close();
}

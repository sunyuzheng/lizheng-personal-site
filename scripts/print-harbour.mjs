// Run pnpm community:prints against a freshly generated graph with Chrome installed.
import { chromium } from "playwright-core";
import { mkdir } from "node:fs/promises";
import { readFile, writeFile } from "node:fs/promises";
import { build } from "esbuild";
import sharp from "sharp";

const file = JSON.parse(
  await readFile("client/public/community/graph.json", "utf8")
);
const bundle = await build({
  entryPoints: ["scripts/home-harbour.mjs"],
  bundle: true,
  format: "iife",
  globalName: "Harbour",
  write: false,
  platform: "browser",
  loader: { ".css": "empty" },
  define: { "import.meta.env.DEV": "false" },
});
const b = await chromium.launch({ channel: "chrome" });
try {
  const p = await b.newPage({
    viewport: { width: 1440, height: 900 },
    deviceScaleFactor: 2,
  });
  await p.addScriptTag({ content: bundle.outputFiles[0].text });
  const { plans, images } = await p.evaluate(
    data => Harbour.render(data),
    file
  );
  const buffer = url => Buffer.from(url.split(",")[1], "base64");
  // Posters cover the network gap only. Full DPR prints are reserved for
  // the opening, where individual windows stay on screen.
  for (const [name, width] of [
    ["community-app/poster", 1440],
    ["community-app/poster-mobile", 585],
  ]) {
    const bytes = await sharp(buffer(images[name]))
      .resize(width)
      .webp({ quality: 75 })
      .toBuffer();
    images[name] = "data:image/webp;base64," + bytes.toString("base64");
  }
  if (process.argv.includes("--pack")) {
    await mkdir("tmp/community-graph", { recursive: true });
    await writeFile(
      "tmp/community-graph/harbour-v1.json",
      JSON.stringify({ plans, images })
    );
  } else {
    const plate = await p.evaluate(() => Harbour.etching().toDataURL());
    await sharp(buffer(plate))
      .resize(3000)
      .webp({ quality: 79, alphaQuality: 74 })
      .toFile("client/public/home/florence.webp");
    await sharp(buffer(plate))
      .resize(1900)
      .webp({ quality: 74, alphaQuality: 72 })
      .toFile("client/public/home/florence-mobile.webp");
    for (const [name, url] of Object.entries(images))
      await writeFile("client/" + name + ".webp", buffer(url));
    await writeFile(
      "client/src/components/home/harbour-paths.json",
      JSON.stringify(plans) + "\n"
    );
  }
  console.log(plans.wide.scenes.length + " matched projections");
} finally {
  await b.close();
}

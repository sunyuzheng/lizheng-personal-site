// The build reads exactly one public object, never four independently
// expiring images. Only the existing daily publisher has a write token.
import { readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { resolve } from "node:path";
import { createHash } from "node:crypto";
import sharp from "sharp";
import { CITY_DATA_URL } from "../shared/community-facts";
import bundled from "../client/src/components/home/harbour-paths.json";

const object = "harbour-v1.json";
const projections = ["wide", "narrow"] as const;
const files = {
  "public/home/harbour": [2880, 1080],
  "public/home/harbour-mobile": [780, 810],
  "community-app/poster": [1440, 900],
  "community-app/poster-mobile": [585, 1266],
};

type Pack = { plans: typeof bundled; images: Record<string, string> };
export async function verifySnapshot(raw: string) {
  if (raw.length > 6_000_000) throw Error("Oversized print");
  const pack = JSON.parse(raw) as Pack;
  const { plans, images } = pack;
  const { generatedAt, members, scenes } = plans.wide;
  if (
    !/^\d{4}-\d\d-\d\d$/.test(generatedAt) ||
    !Number.isFinite(Date.parse(generatedAt)) ||
    !Number.isSafeInteger(members) ||
    members < bundled.wide.members * 0.9 ||
    scenes.length < 16 ||
    scenes.length > 48 ||
    new Set(scenes.map(s => s.link)).size !== scenes.length
  )
    throw Error("Invalid city print");
  for (const key of projections) {
    const p = plans[key],
      expected = bundled[key];
    if (
      p.members !== members ||
      p.generatedAt !== generatedAt ||
      p.scenes.length !== scenes.length ||
      p.width !== expected.width ||
      p.height !== expected.height ||
      p.shore !== expected.shore
    )
      throw Error("Mismatched view");
    p.scenes.forEach(({ link, arc, strength, branches }, i) => {
      if (
        !/^#person\/[a-z0-9]{1,7}$/.test(link) ||
        scenes[i].link !== link ||
        branches.length > 4 ||
        branches.length < 2
      )
        throw Error("Mismatched handoff");
      for (const [weight, ...path] of [[strength, ...arc], ...branches]) {
        if (
          !Number.isFinite(weight) ||
          weight < 0 ||
          weight > 1 ||
          !path.every(Number.isFinite) ||
          path.length !== 8 ||
          path[0] !== arc[0] ||
          path[1] !== arc[1] ||
          [0, 6].some(
            j =>
              path[j] <= 0 ||
              path[j] >= p.width ||
              path[j + 1] <= 0 ||
              path[j + 1] >= p.shore
          )
        )
          throw Error("Invalid crossing");
      }
    });
  }
  const buffers = new Map<string, Buffer>();
  for (const [file, [width, height]] of Object.entries(files)) {
    const url = images[file];
    if (!url.startsWith("data:image/webp;base64,"))
      throw Error("Missing image");
    const data = Buffer.from(url.slice(url.indexOf(",") + 1), "base64");
    const info = await sharp(data).metadata();
    if (
      info.format !== "webp" ||
      info.width !== width ||
      info.height !== height
    )
      throw Error("Wrong print dimensions");
    await sharp(data).resize(1).toBuffer();
    buffers.set("client/" + file + ".webp", data);
  }
  return { plans, buffers };
}

async function main() {
  const mode = process.argv[2];
  if (mode === "--sync") {
    if (!process.env.VERCEL) return;
    let verified;
    try {
      const response = await fetch(new URL(object, CITY_DATA_URL), {
        signal: AbortSignal.timeout(6500),
      });
      if (!response.ok) throw Error("HTTP " + response.status);
      verified = await verifySnapshot(await response.text());
      if (verified.plans.wide.generatedAt <= bundled.wide.generatedAt) return;
    } catch (error) {
      console.log("Keeping bundled city snapshot", String(error));
      return;
    }
    // No write before validation. Fail the build on a disk error rather
    // than allow a changed image to deploy with a previous coordinate set.
    for (const [name, bytes] of verified.buffers) await writeFile(name, bytes);
    await writeFile(
      "client/src/components/home/harbour-paths.json",
      JSON.stringify(verified.plans) + "\n"
    );
    console.log("Building with city print", verified.plans.wide.generatedAt);
    return;
  }
  const raw = await readFile("tmp/community-graph/" + object, "utf8");
  const { plans } = await verifySnapshot(raw);
  console.log(
    "Validated",
    plans.wide.generatedAt,
    plans.wide.scenes.length,
    "scenes per view"
  );
  if (mode !== "--publish") return;
  const token = process.env.BLOB_READ_WRITE_TOKEN;
  if (!token) throw Error("A publisher token is required");
  const { BLOB_DIR, publishJson, readPublished } = await import(
    "./community/blob"
  );
  const path = BLOB_DIR + "/" + object;
  const online = await readPublished<{ generatedAt: string; count: number }>(
    BLOB_DIR + "/graph.json",
    token
  );
  if (
    online?.generatedAt !== plans.wide.generatedAt ||
    online.count !== plans.wide.members
  )
    throw Error("Print does not match the published graph");
  const digest = (s: string) => createHash("sha256").update(s).digest("hex");
  const expected = digest(raw);
  await publishJson<Pack>(
    path,
    raw,
    token,
    p => digest(JSON.stringify(p)) === expected
  );
}
if (
  process.argv[1] &&
  resolve(process.argv[1]) === fileURLToPath(import.meta.url)
)
  void main();

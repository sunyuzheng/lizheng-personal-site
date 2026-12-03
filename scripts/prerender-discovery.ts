/**
 * The files search engines and AI assistants read that no page owns. Runs last in `pnpm build`.
 *
 *   llms.txt           www.lizheng.ai/llms.txt, written from the site's fact modules and the
 *                      homepage's featured essays (scripts/llms-txt.ts)
 *   ask-app/llms.txt   ask.lizheng.ai/llms.txt (vercel.json routes it on that host)
 */
import fs from "node:fs";
import path from "node:path";
import { buildAskLlmsTxt, buildLlmsTxt } from "./llms-txt.ts";

const dist = path.resolve("dist/public");
if (!fs.existsSync(dist)) throw new Error("dist/public is missing: run vite build first");

const write = (file: string, text: string) => {
  const target = path.join(dist, file);
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.writeFileSync(target, text);
};

write("llms.txt", buildLlmsTxt());
write("ask-app/llms.txt", buildAskLlmsTxt());
console.log("✅ llms.txt written for www.lizheng.ai and ask.lizheng.ai");

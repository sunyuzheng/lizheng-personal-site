// Writes the pages under /writing into the built site: Yuzheng's own essays (scripts/essay-pages.ts) and the
// Chinese editions of his Statsig blog posts (scripts/writing-pages.ts).
import path from "node:path";
import { fileURLToPath } from "node:url";
import { writeEssayPages } from "./essay-pages.ts";
import { writeWritingPages } from "./writing-pages.ts";

const dist = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "dist", "public");
console.log(`✅ 文章：${writeEssayPages(dist)} 页，Statsig文章：${writeWritingPages(dist)} 页`);

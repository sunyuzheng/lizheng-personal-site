// Writes every conversation's full text into the built site (scripts/transcripts/).
import path from "node:path";
import { fileURLToPath } from "node:url";
import { planTranscripts } from "./transcripts/plan.ts";
import { writeTranscripts } from "./transcripts/page.ts";

const dist = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "dist", "public");
const { pages } = planTranscripts();
writeTranscripts(dist, pages);
console.log(`✅ 访谈全文：${pages.length} 页`);

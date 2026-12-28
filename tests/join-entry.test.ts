import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { SITE_COPY } from "../client/src/components/site/site-content";
import { writeBookPages } from "../scripts/book-pages.ts";
import { writeDeckPages } from "../scripts/deck-pages.ts";
import { writeEssayPages } from "../scripts/essay-pages.ts";
import { renderIdeas } from "../scripts/library/ideas.ts";
import { renderReading } from "../scripts/reading-pages.ts";
import { writeWritingPages } from "../scripts/writing-pages.ts";
import { renderMissingPage as missingAnswer } from "../shared/ask-public-page.js";
import { joinEntry } from "../shared/join-entry.ts";
import { topicIds } from "../shared/reading.ts";
import { renderMissingPage as missingProject } from "../shared/wall-pages.ts";

const JOIN = /<a class="join" href="https:\/\/www\.superlinear\.academy\/[?"]/g;

describe("the way into the community on the pages people reach from a search", () => {
  it("carries the name the site's own header gives it", () => {
    for (const lang of ["zh", "en"] as const) {
      expect(joinEntry(lang).replace(/<[^>]*>/g, "")).toBe(
        SITE_COPY[lang].join
      );
    }
  });

  it("is once in the header of every article, chapter, deck, topic, answer and project page", () => {
    const dist = fs.mkdtempSync(path.join(os.tmpdir(), "join-entry-"));
    const written =
      writeWritingPages(dist) +
      writeEssayPages(dist) +
      writeBookPages(dist) +
      writeDeckPages(dist);
    const pages = new Map(
      (fs.readdirSync(dist, { recursive: true }) as string[])
        .filter(file => file.endsWith("index.html"))
        .map(file => [file, fs.readFileSync(path.join(dist, file), "utf-8")])
    );
    expect(pages.size).toBe(written);
    pages.set("/topics", renderReading());
    for (const id of topicIds) pages.set(`/topics/${id}`, renderReading(id));
    pages.set("/ideas", renderIdeas());
    pages.set("/ask", missingAnswer());
    pages.set("/wall/p", missingProject());
    for (const [page, html] of pages)
      expect(html.match(JOIN) ?? [], page).toHaveLength(1);
  });
});

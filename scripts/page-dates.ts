/**
 * `pnpm page:dates`: each page's stated date (its `lastModified`, which becomes the sitemap's
 * lastmod and the page's dateModified) beside the last commit to the files its words live in.
 *
 * A commit is not always a change a reader would see (a refactor, a style fix), so this only
 * lists; a person decides. A page marked "←" has commits newer than its date: open the diff, and
 * if the words changed, move the date. Dates are Pacific time, like the rest of the site's notes.
 */
import { execFileSync } from "node:child_process";
import {
  AFFILIATE_PAGE_META,
  COLLAB_PAGE_META,
  CREATOR_COLLAB_PAGE_META,
  ENTERPRISE_TRAINING_PAGE_META,
} from "../shared/collab-meta.ts";
import { COURSES_PAGE_META } from "../shared/courses.ts";
import {
  ABOUT_PAGE_META,
  INDEPENDENT_PAGE_META,
  BOOKS_PAGE_META,
  DECKS_PAGE_META,
  GUEST_INVITATION_PAGE_META,
  HOME_PAGE_META,
  PODCAST_PAGE_META,
  ZHENBENSHI_PAGE_META,
} from "../shared/page-meta.ts";
import { PRODUCT_GUIDE_META } from "../shared/product-guide.ts";

const pages = "client/src/pages";
const PAGES: { name: string; stated: (string | undefined)[]; files: string[] }[] = [
  { name: "/", stated: [HOME_PAGE_META.zh.lastModified, HOME_PAGE_META.en.lastModified], files: [`${pages}/Home.tsx`, "client/src/components/home"] },
  { name: "/independent", stated: [INDEPENDENT_PAGE_META.lastModified], files: [`${pages}/Independent.tsx`] },
  { name: "/about", stated: [ABOUT_PAGE_META.zh.lastModified, ABOUT_PAGE_META.en.lastModified], files: [`${pages}/About.tsx`] },
  { name: "/for-agents", stated: [PRODUCT_GUIDE_META.zh.lastModified, PRODUCT_GUIDE_META.en.lastModified], files: [`${pages}/ProductGuide.tsx`, "shared/product-guide.ts"] },
  { name: "/courses", stated: [COURSES_PAGE_META.zh.lastModified, COURSES_PAGE_META.en.lastModified], files: [`${pages}/Courses.tsx`, "shared/courses.ts"] },
  { name: "/books", stated: [BOOKS_PAGE_META.zh.lastModified, BOOKS_PAGE_META.en.lastModified], files: [`${pages}/Books.tsx`, "client/src/components/books", "client/src/pages/books.css"] },
  { name: "/collab", stated: [COLLAB_PAGE_META.zh.lastModified, COLLAB_PAGE_META.en.lastModified], files: [`${pages}/Collab.tsx`] },
  { name: "/collab/creators", stated: [CREATOR_COLLAB_PAGE_META.zh.lastModified, CREATOR_COLLAB_PAGE_META.en.lastModified], files: [`${pages}/CreatorCollab.tsx`] },
  { name: "/collab/enterprise", stated: [ENTERPRISE_TRAINING_PAGE_META.zh.lastModified, ENTERPRISE_TRAINING_PAGE_META.en.lastModified], files: [`${pages}/EnterpriseTraining.tsx`] },
  { name: "/collab/affiliate", stated: [AFFILIATE_PAGE_META.lastModified], files: [`${pages}/Affiliate.tsx`, "shared/affiliate.ts"] },
  { name: "/zbs", stated: [ZHENBENSHI_PAGE_META.lastModified], files: [`${pages}/ZhenbenShi.tsx`] },
  { name: "/decks", stated: [DECKS_PAGE_META.zh.lastModified, DECKS_PAGE_META.en.lastModified], files: [`${pages}/Decks.tsx`, "shared/deck-index.ts"] },
  { name: "podcast.lizheng.ai", stated: [PODCAST_PAGE_META.lastModified], files: [`${pages}/Podcast.tsx`] },
  { name: "speaker.lizheng.ai", stated: [GUEST_INVITATION_PAGE_META.lastModified], files: [`${pages}/GuestInvitation.tsx`] },
];

const lastCommits = (files: string[]) =>
  execFileSync(
    "git",
    ["log", "-3", "--date=format-local:%Y-%m-%d", "--format=%ad %s", "--", ...files],
    { encoding: "utf8", env: { ...process.env, TZ: "America/Los_Angeles" } }
  )
    .trim()
    .split("\n")
    .filter(Boolean);

for (const page of PAGES) {
  const stated = [...new Set(page.stated)].map(date => date ?? "none").join(" / ");
  const commits = lastCommits(page.files);
  const newest = commits[0]?.slice(0, 10) ?? "";
  const behind = page.stated.some(date => !date || date < newest);
  console.log(`${behind ? "←" : " "} ${page.name.padEnd(20)} says ${stated}`);
  for (const commit of commits) console.log(`      ${commit.slice(0, 96)}`);
}

import type { Lang } from "@/contexts/LanguageContext";

// Chinese is the site's default language: every page lives at its plain path
// (/, /about, /collab …) and its English version, where there is one, lives
// under /en. Old /zh/… addresses redirect to the plain paths (vercel.json).
const ZH_TO_EN_PATH: Record<string, string> = {
  "/": "/en",
  "/about": "/en/about",
  "/courses": "/en/courses",
  "/for-agents": "/en/for-agents",
  "/books": "/en/books",
  "/collab": "/en/collab",
  "/collab/creators": "/en/collab/creators",
  "/collab/enterprise": "/en/collab/enterprise",
  "/experiment/vercel": "/en/experiment/vercel",
  "/experiment/emil": "/en/experiment/emil",
  "/decks": "/en/decks",
  // Kept in step with englishSlugs (shared/english-guests.ts) by tests/transcripts.test.ts, without
  // pulling the guest pages' text into every page.
  "/guests/jinjing-liang": "/en/guests/jinjing-liang",
  "/guests/ethan-evans": "/en/guests/ethan-evans",
  "/guests/marco-casalaina": "/en/guests/marco-casalaina",
};

const EN_TO_ZH_PATH = Object.fromEntries(
  Object.entries(ZH_TO_EN_PATH).map(([zhPath, enPath]) => [enPath, zhPath])
) as Record<string, string>;

/** The language a path is written in: /en and /en/… are English. */
export function langForPath(pathname: string): Lang {
  return pathname === "/en" || pathname.startsWith("/en/") ? "en" : "zh";
}

/**
 * Guest profiles without a separate English edition have one address:
 * they keep the language the visitor was reading in and switch in place.
 */
export function followsReaderLanguage(pathname: string): boolean {
  return pathname === "/guests" || (pathname.startsWith("/guests/") && !ZH_TO_EN_PATH[pathname.replace(/\/$/, "")]);
}

/** The same page in the requested language, when both versions exist. */
export function withLanguage(href: string, lang: Lang): string {
  if (!href.startsWith("/") || href.startsWith("//")) {
    return href;
  }
  const url = new URL(href, "https://www.lizheng.ai");
  if (url.pathname === "/book") url.pathname = "/books";
  if (url.pathname === "/en/book") url.pathname = "/en/books";
  if (/^\/(?:en\/)?guests\//.test(url.pathname)) url.pathname = url.pathname.replace(/\/$/, "");
  url.searchParams.delete("lang");
  const mapped =
    lang === "en" ? ZH_TO_EN_PATH[url.pathname] : EN_TO_ZH_PATH[url.pathname];
  if (mapped) url.pathname = mapped;
  return `${url.pathname}${url.search}${url.hash}`;
}

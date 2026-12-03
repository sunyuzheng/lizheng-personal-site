import Ask from "@/components/home/Ask";
import Calls from "@/components/home/Calls";
import CareerPath from "@/components/home/CareerPath";
import City from "@/components/home/City";
import Hero from "@/components/home/Hero";
import Invite from "@/components/home/Invite";
import Join from "@/components/home/Join";
import Proof from "@/components/home/Proof";
import Talks from "@/components/home/Talks";
import Wall from "@/components/home/Wall";
import Works from "@/components/home/Works";
import Writing from "@/components/home/Writing";
import SiteFooter from "@/components/site/SiteFooter";
import SiteHeader from "@/components/site/SiteHeader";
import { SECTION } from "@/components/home/content";
import { useLanguage, type Lang } from "@/contexts/LanguageContext";
import { watchUsage, type UsageMark } from "@/lib/ask-usage";
import { linkTarget } from "@/lib/link-target";
import { track } from "@vercel/analytics";
import { applyPageSeo } from "@/lib/seo";
import { HOME_PAGE_META, languageAlternates } from "@shared/page-meta";
import { buildHomeStructuredData } from "@shared/structured-data";
import { useEffect, useRef, type RefObject } from "react";

// The chapters whose arrival on screen the owner's usage stats count (lib/ask-usage), in page
// order; the Ask section counts itself (h_seen). c_works keeps its name for the books chapter.
const CHAPTERS: [string, UsageMark][] = [
  [SECTION.academy, "c_city"], [SECTION.talks, "c_talks"], [SECTION.works, "c_works"],
  [SECTION.calls, "c_calls"], [SECTION.writing, "c_writing"], [SECTION.join, "c_join"],
];

/**
 * Counts the homepage for its owner: which chapters come into view (Ops 「使用情况」), and which
 * links are followed, by section and destination (Vercel Analytics event "Home Link"). The Ask
 * section counts its own actions.
 */
function useHomeCounts(rootRef: RefObject<HTMLElement | null>, lang: Lang) {
  useEffect(() => {
    for (const [id, mark] of CHAPTERS) watchUsage(document.getElementById(id), mark);
  }, [lang]);
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const onClick = (event: MouseEvent) => {
      const link = (event.target as Element | null)?.closest?.("a[href]") as HTMLAnchorElement | null;
      if (!link || link.closest("#ask-lizheng")) return;
      // The chapter's id; blocks without one (the numbers, the photos, the closing invitation)
      // by their own class name; the header and footer by name.
      const owner = link.closest("section[id], header, footer") ?? link.closest("section");
      const section = !owner ? "page" : owner.id || (owner.tagName === "SECTION" ? owner.classList[owner.classList.length - 1] : owner.tagName.toLowerCase());
      try {
        track("Home Link", { section: section || "page", to: linkTarget(link.href, location.href) });
      } catch {}
    };
    root.addEventListener("click", onClick);
    return () => root.removeEventListener("click", onClick);
  }, [rootRef]);
}

export default function Home() {
  const { lang } = useLanguage();
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const meta = HOME_PAGE_META[lang];
    return applyPageSeo({
      ...meta,
      type: "profile",
      locale: lang === "zh" ? "zh_CN" : "en_US",
      alternates: languageAlternates(
        HOME_PAGE_META.en.canonical,
        HOME_PAGE_META.zh.canonical
      ),
      jsonLd: buildHomeStructuredData(lang, meta.canonical),
    });
  }, [lang]);

  useHomeCounts(rootRef, lang);

  return (
    <div
      ref={rootRef}
      className={lang === "en" ? "lz-home l-en" : "lz-home"}
      lang={lang === "en" ? "en" : "zh-CN"}
    >
      <SiteHeader variant="overlay" />
      <main>
        {/* The first screen: the hero takes whatever height the three parts under it leave of the
            window (on a wide one; on a narrower one, what the career band leaves). On a wide
            window the three parts stand side by side as three columns on one grid (.cols; English
            keeps them one under another: its names and positions run too long for a column). */}
        <div className="first-screen">
          <Hero lang={lang} />
          <div className={lang === "en" ? "told-band" : "told-band cols"}>
            <div className="told-grid">
              <CareerPath lang={lang} told />
              <Proof lang={lang} />
            </div>
          </div>
        </div>
        <City lang={lang} />
        <Wall lang={lang} />
        <Ask lang={lang} />
        <Talks lang={lang} />
        <Works lang={lang} />
        <Calls lang={lang} />
        <Writing lang={lang} />
        <Join lang={lang} />
        <Invite lang={lang} />
      </main>
      <SiteFooter />
    </div>
  );
}

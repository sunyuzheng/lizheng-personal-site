import SiteFooter from "@/components/site/SiteFooter";
import SiteHeader from "@/components/site/SiteHeader";
import { useLanguage } from "@/contexts/LanguageContext";
import { withLanguage } from "@/lib/language-url";
import { cn } from "@/lib/utils";
import { track } from "@vercel/analytics";
import type { MouseEvent, ReactNode } from "react";
import { Link } from "wouter";
import { ext } from "@/lib/outbound";

// Only a fixed action is counted. Never send a query, chapter text or clipboard content.
function recordReading(event: MouseEvent<HTMLElement>) {
  if (!(event.target instanceof Element)) return;
  const link = event.target.closest("a");
  if (!link) return;
  let action: string | undefined;
  if (link.closest(".lz-chapter-hits")) action = "chapter_result";
  else if (link.closest(".lz-episode-chapters")) action = "chapter_play_link";
  else if (link.matches(".lz-guest-featured,.lz-guest-watch")) action = "featured_link";
  else if (link.matches(".lz-read-case")) action = "open_feature";
  else if (link.matches('a[href^="/topics/"]')) action = "topic";
  else if (link.closest('[data-evidence="parallel"]')) action = "another_guest";
  else if (link.closest("#guest-guide,.lz-opening-question")) action = "listen_link";
  if (action) track("Guest Reading", { action });
}

interface GuestsLayoutProps {
  children: ReactNode;
}

/** The guest directory and guest pages: a forest stage per page, then paper (guests.css). */
export default function GuestsLayout({ children }: GuestsLayoutProps) {
  const { lang } = useLanguage();
  return (
    <div className={cn("lz-site lz-guests relative min-h-screen", lang === "en" && "l-en")}>
      <SiteHeader />
      <main className="relative z-10" onClick={recordReading}>{children}</main>
      <p className="lz-guests-credit wrap">
        <span>{lang === "en" ? "Interview videos © their rights holders" : "访谈视频版权所有"}</span>
        <a {...ext("https://www.youtube.com/@kedaibiao")}>
          {lang === "en" ? "Subscribe on YouTube ↗" : "订阅频道 ↗"}
        </a>
        <Link href={withLanguage("/collab/creators", lang)}>
          {lang === "en" ? "Invite me to your show" : "邀请我上节目"}
        </Link>
      </p>
      <SiteFooter />
    </div>
  );
}

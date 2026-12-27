import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { track } from "@vercel/analytics";
import type { Lang } from "@/contexts/LanguageContext";
import { ext } from "@/lib/outbound";
import type { GuestEpisode, GuestProfile } from "@shared/guest-data";
import { chapterUrl, type EpisodeNotes } from "@shared/guest-episode-notes";
import {
  chapterId,
  chapterSource,
  findGuestChapters,
  searchableChapterCount,
} from "@shared/guest-chapters";

export { searchableChapterCount };

const COPY = {
  zh: {
    more: (n: number, full: boolean) =>
      full ? `看简介全文和${n}个章节` : `看${n}个章节`,
    less: "收起",
    chapters: "章节",
    search: "查找节目和章节",
    hint: "输入关键词",
    clear: "清空",
    found: (n: number) => `找到${n}期`,
    none: "没有找到。换个关键词试试。",
    copy: "复制出处",
    copied: "已复制出处",
    manual: "请手动复制出处",
    close: "关闭",
  },
  en: {
    more: (n: number, full: boolean) =>
      full
        ? `Read the full description and ${n} chapters`
        : `See the ${n} chapters`,
    less: "Show less",
    chapters: "Chapters",
    search: "Search episodes and chapters",
    hint: "Enter keywords",
    clear: "Clear",
    found: (n: number) => `Found ${n} episode${n === 1 ? "" : "s"}`,
    none: "No matches. Try another keyword.",
    copy: "Copy source",
    copied: "Source copied",
    manual: "Copy the source manually",
    close: "Close",
  },
} as const;

export function CopySource({
  text,
  lang,
  describedBy,
}: {
  text: string;
  lang: Lang;
  describedBy?: string;
}) {
  const copy = COPY[lang];
  async function copyText() {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      // Embedded browsers may omit the Clipboard API or deny access.
      toast.info(copy.manual, {
        id: "guest-source",
        duration: Infinity,
        description: (
          <textarea
            key={text}
            aria-label={copy.manual}
            className="lz-source-manual"
            readOnly
            autoFocus
            onFocus={event => event.currentTarget.select()}
            value={text}
            cols={15}
            rows={5}
          />
        ),
        cancel: { label: copy.close, onClick: () => {} },
      });
      return;
    }
    track("Guest Reading", {
      action: describedBy ? "copy_chapter" : "copy_feature",
    });
    // Sonner merges updates for an existing id. Clear any earlier manual copy.
    toast.success(copy.copied, {
      id: "guest-source",
      duration: 2000,
      description: undefined,
      cancel: undefined,
    });
  }
  return (
    <button
      type="button"
      className="lz-copy-source"
      aria-describedby={describedBy}
      onClick={copyText}
    >
      {copy.copy}
    </button>
  );
}

function Paragraph({ text }: { text: string }) {
  const lines = text.split("\n");
  return (
    <p>
      {lines.map((line, i) => (
        <span key={i}>
          {i > 0 && <br />}
          {line}
        </span>
      ))}
    </p>
  );
}

type GuestProps = { guest: GuestProfile; lang: Lang };

export function EpisodeNotesBlock({
  guest,
  episode,
  notes,
  lang,
}: GuestProps & {
  episode: GuestEpisode;
  notes: EpisodeNotes;
}) {
  const copy = COPY[lang];
  const [first, ...rest] = notes.summary;
  // A long opening paragraph is clamped by guests.css until the reader opens the fold.
  const full =
    rest.length > 0 ||
    (!!first && (first.length > 100 || first.includes("\n")));
  return (
    <div className="lz-episode-notes">
      {first && <Paragraph text={first} />}
      <details>
        <summary>
          <span className="closed">
            {copy.more(notes.chapters.length, full)}
          </span>
          <span className="opened">{copy.less}</span>
        </summary>
        {rest.map((paragraph, i) => (
          <Paragraph key={i} text={paragraph} />
        ))}
        <ol className="lz-episode-chapters" aria-label={copy.chapters}>
          {notes.chapters.map(chapter => {
            const id = chapterId(episode, chapter);
            const label = id && `label-${id}`;
            return (
              <li key={chapter.seconds} id={id} tabIndex={-1}>
                <a
                  id={label}
                  {...ext(chapterUrl(episode.url, chapter.seconds))}
                >
                  <span>{chapter.time}</span>
                  {chapter.title}
                </a>
                <CopySource
                  text={chapterSource(guest, episode, chapter, lang)}
                  lang={lang}
                  describedBy={label}
                />
              </li>
            );
          })}
        </ol>
      </details>
    </div>
  );
}

export function GuestChapterSearch({ guest, lang }: GuestProps) {
  if (!searchableChapterCount(guest)) return null;
  return <ChapterSearch key={guest.slug} guest={guest} lang={lang} />;
}

function ChapterSearch({ guest, lang }: GuestProps) {
  const copy = COPY[lang];
  const input = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");
  const results = findGuestChapters(guest, query);

  return (
    <div
      className="lz-chapter-search"
      role="search"
      id="find-chapters"
      aria-label={copy.search}
    >
      <label htmlFor="chapter-keywords">{copy.search}</label>
      <div className="lz-chapter-field">
        <input
          id="chapter-keywords"
          ref={input}
          type="search"
          autoComplete="off"
          autoCorrect="off"
          spellCheck={false}
          value={query}
          onChange={event => setQuery(event.target.value)}
          placeholder={copy.hint}
        />
        {query && (
          <button
            type="button"
            onClick={() => {
              setQuery("");
              input.current?.focus();
            }}
          >
            {copy.clear}
          </button>
        )}
      </div>
      <p role="status">
        {query.trim() &&
          (results.length ? copy.found(results.length) : copy.none)}
      </p>
      {!!results.length && (
        <ol className="lz-chapter-hits">
          {results.map(({ episode, chapters }) => (
            <li key={episode.url}>
              <a
                {...(episode.videoId
                  ? { href: `#video-${episode.videoId}` }
                  : ext(episode.url))}
              >
                {episode.title}
              </a>
              {chapters.map(chapter => {
                const id = chapterId(episode, chapter);
                return (
                  <a
                    key={chapter.seconds}
                    {...(id
                      ? { href: `#${id}` }
                      : ext(chapterUrl(episode.url, chapter.seconds)))}
                  >
                    <span>{chapter.time}</span>
                    {chapter.title}
                  </a>
                );
              })}
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}

/** RouteScroll may run before this lazy page has mounted. Open the matching fold
 * before measuring, including when a reader returns to an already selected hash. */
export function GuestHashTarget({ slug }: { slug: string }) {
  useEffect(() => {
    const path = window.location.pathname;
    let frame = 0;
    let current: HTMLElement | null = null;
    function reveal() {
      window.cancelAnimationFrame(frame);
      // history.pushState changes the URL without updating CSS :target.
      current?.removeAttribute("data-current");
      const id = window.location.hash.slice(1);
      if (
        path !== window.location.pathname ||
        !/^(?:video-[\w-]+|guest-feature|guest-profile|note-[a-z0-9-]+|guest-guide|guest-introductions|find-chapters)$/.test(
          id
        )
      )
        return;
      const target = document.getElementById(id);
      if (!target) return;
      current = target;
      current.setAttribute("data-current", "");
      for (
        let fold = target.closest("details");
        fold;
        fold = fold.parentElement?.closest("details") ?? null
      ) {
        fold.open = true;
      }
      frame = window.requestAnimationFrame(() => {
        if (id === "find-chapters")
          target.querySelector("input")?.focus({ preventScroll: true });
        else if (
          target.matches(
            ".lz-episode-chapters li, .lz-note-part, .lz-note-profile, .lz-orca-story article"
          )
        )
          target.focus({ preventScroll: true });
        target.scrollIntoView({ block: "start" });
      });
    }
    function repeat(event: MouseEvent) {
      if (
        event.defaultPrevented ||
        event.button ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey
      )
        return;
      const link =
        event.target instanceof Element &&
        event.target.closest<HTMLAnchorElement>("a[href]");
      if (
        link &&
        !link.target &&
        link.hash &&
        link.href === window.location.href
      )
        reveal();
    }
    reveal();
    // On reload Chromium can restore a pixel offset *after* pageshow. The
    // search results above the chapter are gone, so that offset is stale.
    // Reapply the same chapter on the next frame unless the reader moved.
    const pending = new AbortController();
    const initial = window.location.hash;
    if (
      /^#video-[\w-]+-at-\d+s$/.test(initial) &&
      document.readyState !== "complete"
    ) {
      const signal = pending.signal;
      for (const type of ["wheel", "touchstart", "pointerdown", "keydown"]) {
        window.addEventListener(type, () => pending.abort(), {
          signal,
          passive: true,
        });
      }
      window.addEventListener(
        "pageshow",
        event => {
          pending.abort();
          if (!event.persisted && window.location.hash === initial) reveal();
        },
        { signal, once: true }
      );
    }
    window.addEventListener("hashchange", reveal);
    // Wouter dispatches pushState on in-app navigations that do not fire hashchange.
    window.addEventListener("pushState", reveal);
    document.addEventListener("click", repeat);
    return () => {
      pending.abort();
      window.cancelAnimationFrame(frame);
      current?.removeAttribute("data-current");
      window.removeEventListener("hashchange", reveal);
      window.removeEventListener("pushState", reveal);
      document.removeEventListener("click", repeat);
    };
  }, [slug]);
  return null;
}

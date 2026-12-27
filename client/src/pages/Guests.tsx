import { displayImage } from "@shared/display-images";
import { KEY_GUESTS, guestStill } from "@shared/guest-cards";
import GuestsLayout from "@/components/guests/GuestsLayout";
import { useLanguage } from "@/contexts/LanguageContext";
import { useGuestDirectory } from "@/hooks/useGuestDirectory";
import { withLanguage } from "@/lib/language-url";
import { applyPageSeo } from "@/lib/seo";
import { getGuestsPageMeta, guestLine, guestYears, guestsByYear, guestsNewestFirst, type GuestProfile } from "@shared/guest-data";
import { guestFilters, guestMatchesFilter } from "@shared/guest-filters";
import { guestQueryMatch, type GuestMatch } from "@shared/guest-search";
import { buildGuestsListStructuredData } from "@shared/guest-structured-data";
import { useEffect, useMemo, useState } from "react";
import { Link } from "wouter";

const COPY = {
  zh: {
    title: "嘉宾与对谈",
    lede: (people: number, programmes: number, since: number) => `${people}位嘉宾，${programmes}个视频，从${since}年录到现在。`,
    search: "搜名字、公司或话题",
    clear: "清空",
    shortcuts: "按公司或身份看",
    shortcut: (label: string, n: number) => `${label}，${n}位`,
    found: (n: number) => `找到${n}位`,
    all: "看全部嘉宾",
    none: "没有找到。换个名字或话题试试。",
    people: (n: number) => `${n}位`,
    episodes: (n: number) => `${n}个视频`,
    cover: (name: string) => `${name}的访谈封面`,
    still: (name: string) => `${name}在节目里`,
    first: "先看这几位",
  },
  en: {
    title: "Guests & conversations",
    lede: (people: number, programmes: number, since: number) => `${people} guests, ${programmes} videos, recorded from ${since} to now.`,
    search: "Search a name, company or topic",
    clear: "Clear",
    shortcuts: "Browse by company or role",
    shortcut: (label: string, n: number) => `${label}, ${n} guest${n === 1 ? "" : "s"}`,
    found: (n: number) => `${n} found`,
    all: "See all guests",
    none: "Nothing found. Try another name or topic.",
    people: (n: number) => `${n} guest${n === 1 ? "" : "s"}`,
    episodes: (n: number) => `${n} video${n === 1 ? "" : "s"}`,
    cover: (name: string) => `Interview cover — ${name}`,
    still: (name: string) => `${name} on the show`,
    first: "Start with these",
  },
} as const;

// What the visitor was looking at when they opened a guest: coming Back finds the same list.
// Kept for the visit only; a fresh load starts from the whole directory, as the built page does.
const remembered = { query: "", filter: "" };

function GuestItem({ guest, lang, underYear, eager, match }: { match?: GuestMatch; guest: GuestProfile; lang: "en" | "zh"; underYear: boolean; eager: boolean }) {
  const copy = COPY[lang];
  const name = lang === "en" && guest.guest_en_name ? guest.guest_en_name : guest.guest_name;
  // Under a year's heading the year is already said; only a span of years adds something.
  const years = underYear && guest.first_year === guest.last_year ? "" : guestYears(guest);
  const intro = guestLine(guest);
  const anchor = match?.target && (lang === "zh" || match.target.startsWith("video-")) ? "#" + match.target : "";
  const still = guestStill(guest.slug);
  return (
    <Link href={withLanguage("/guests/" + guest.slug + anchor, lang)} className="lz-guest">
      <span className="lz-guest-thumb">
        <img
          {...displayImage(
            still ?? guest.primary_episode.thumbnailUrl,
            "(max-width: 639px) 124px, (max-width: 860px) 44vw, (max-width: 1120px) 30vw, 264px"
          )}
          alt={still ? copy.still(name) : copy.cover(name)}
          loading={eager ? "eager" : "lazy"}
          width={320}
          height={180}
        />
      </span>
      <span className="lz-guest-name">{name}</span>
      {intro && <span className="lz-guest-intro">{intro}</span>}
      {match?.title && <span className="lz-guest-match">{match.title} →</span>}
      <span className="lz-guest-meta">{copy.episodes(guest.episode_count)}{years ? ` · ${years}` : ""}</span>
    </Link>
  );
}

export default function Guests() {
  const { lang } = useLanguage();
  const copy = COPY[lang];
  const { guests } = useGuestDirectory();
  const [query, setQuery] = useState(remembered.query);
  const [filter, setFilter] = useState(remembered.filter);

  useEffect(() => {
    remembered.query = query;
    remembered.filter = filter;
  }, [query, filter]);

  useEffect(() => {
    const meta = getGuestsPageMeta(guests);
    return applyPageSeo({ ...meta, jsonLd: buildGuestsListStructuredData(guests, meta.description) });
  }, [guests, lang]);

  const years = useMemo(() => guestsByYear(guests), [guests]);
  const first = useMemo(() => KEY_GUESTS.flatMap(slug => guests.find(guest => guest.slug === slug) ?? []), [guests]);
  const shortcuts = useMemo(() => guestFilters(guests), [guests]);
  const programmes = useMemo(() => new Set(guests.flatMap(guest => guest.episodes.map(episode => episode.url))).size, [guests]);
  const since = Math.min(...guests.map(guest => guest.first_year ?? Infinity));

  const narrowed = Boolean(query.trim() || filter);
  const found = narrowed
    ? guestsNewestFirst(guests).flatMap(guest => {
        if (filter && !guestMatchesFilter(guest, filter)) return [];
        const match = guestQueryMatch(guest, query);
        return match ? [{ guest, match }] : [];
      })
    : [];
  const showAll = () => { setQuery(""); setFilter(""); };

  return (
    <GuestsLayout>
      <section className="lz-guests-stage">
        <div className="wrap">
          <h1 className="lz-guests-title">{copy.title}</h1>
          <p className="lz-guests-lede">{copy.lede(guests.length, programmes, since)}</p>
          <div className="lz-guests-search">
            <input
              type="text"
              enterKeyHint="search"
              aria-label={copy.search}
              value={query}
              onChange={event => setQuery(event.target.value)}
              placeholder={copy.search}
            />
            {query && <button type="button" onClick={() => setQuery("")}>{copy.clear}</button>}
          </div>
          {shortcuts.length > 0 && (
            <ul className="lz-guests-shortcuts" aria-label={copy.shortcuts}>
              {shortcuts.map(item => (
                <li key={item.key}>
                  <button type="button" aria-label={copy.shortcut(item.label[lang], item.count)} aria-pressed={filter === item.key} onClick={() => setFilter(filter === item.key ? "" : item.key)}>
                    {item.label[lang]}<span aria-hidden="true">{item.count}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
          {lang === "zh" && !narrowed && (
            <nav className="lz-topic-nav" aria-label="按问题阅读">
              <a href="/topics/data-science-interview">数据科学模拟面试 →</a>
              <a href="/topics/startup-funding">创业融资 →</a>
              <a href="/topics/coding-agents">多Agent协作 →</a>
            </nav>
          )}
        </div>
      </section>

      <div className="lz-guests-body wrap">
        {narrowed ? (
          <>
            <p className="lz-guests-found" role="status">
              {found.length > 0 ? copy.found(found.length) : copy.none}
              <button type="button" onClick={showAll}>{copy.all}</button>
            </p>
            {found.length > 0 && (
              <ul className="lz-guests-grid">
                {found.map(({ guest, match }, index) => <li key={guest.slug}><GuestItem guest={guest} match={match} lang={lang} underYear={false} eager={index < 8} /></li>)}
              </ul>
            )}
          </>
        ) : (
          <>
            <section className="lz-guests-first" aria-labelledby="guests-first">
              <h2 id="guests-first">{copy.first}</h2>
              <ul className="lz-guests-grid">
                {first.map(guest => (
                  <li key={guest.slug}><GuestItem guest={guest} lang={lang} underYear={false} eager /></li>
                ))}
              </ul>
            </section>
            {years.map((group, groupIndex) => (
              <section key={group.year ?? "undated"} className="lz-guests-year" aria-labelledby={`guests-${group.year ?? "undated"}`}>
                {group.year !== null && (
                  <h2 id={`guests-${group.year}`}>
                    {group.year}<span>{copy.people(group.guests.length)}</span>
                  </h2>
                )}
                <ul className="lz-guests-grid">
                  {group.guests.map((guest, index) => (
                    <li key={guest.slug}><GuestItem guest={guest} lang={lang} underYear={group.year !== null} eager={groupIndex === 0 && index < 4} /></li>
                  ))}
                </ul>
              </section>
            ))}
          </>
        )}
      </div>
    </GuestsLayout>
  );
}

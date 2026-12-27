import { displayImage } from "@shared/display-images";
import GuestsLayout from "@/components/guests/GuestsLayout";
import { GuestReading } from "@/components/guests/GuestReading";
import GuestInsightCard from "@/components/guests/GuestInsightCard";
import GuestCommunityResources from "@/components/guests/GuestCommunityResources";
import { Phrases } from "@/components/home/parts";
import { useLanguage } from "@/contexts/LanguageContext";
import { useGuestDirectory } from "@/hooks/useGuestDirectory";
import { withLanguage } from "@/lib/language-url";
import { applyPageSeo } from "@/lib/seo";
import { getGuestPageMeta, guestAskLink, guestIntro, guestNeighbours, guestYears, introductionSource, type GuestEpisode, type GuestPersonLink, type GuestProfile } from "@shared/guest-data";
import { EpisodeNotesBlock, GuestChapterSearch, GuestHashTarget, searchableChapterCount } from "@/components/guests/GuestChapters";
import { GuestOpening, GuestFeature, EnglishOpening } from "@/components/guests/GuestFeatures";
import { guestSpelling } from "@shared/guest-discovery";
import { resolveGuestProfile } from "@shared/guest-identity";
import { getGuestEnglishInsights, type GuestInsight } from "@shared/guest-insights";
import { buildGuestStructuredData } from "@shared/guest-structured-data";
import { englishTranscriptLinks, transcriptLinks } from "@shared/transcript-links.generated";
import { liang } from "@shared/orca";
import { englishEditions, englishGuest, hasEnglishEdition } from "@shared/english-guests";
import { InterviewNotes } from "@/components/guests/InterviewNotes";
import { OrcaOpening, OrcaProfile } from "@/components/guests/OrcaProfile";
import { useEffect, useMemo, useState } from "react";
import { Link } from "wouter";
import { ext } from "@/lib/outbound";

interface GuestDetailProps {
  slug: string;
}

const COPY = {
  zh: {
    back: "← 全部嘉宾",
    episodes: (n: number) => `${n}个视频`,
    introduced: "节目中的介绍",
    about: "简介：",
    quote: (q: string) => `原话：${q}`,
    members: "成员：",
    memberOf: "所属组合：",
    separator: "、",
    watch: "观看精选的一期 ↗",
    watchCircle: "在超线性学院观看 ↗",
    read: "读访谈全文",
    readEnglish: "读英文访谈全文",
    ask: "在问问立正里查这位嘉宾聊过什么 ↗",
    askGroup: "在问问立正里查他们聊过什么 ↗",
    xiaohongshu: "小红书 ↗",
    playlist: "YouTube合集 ↗",
    community: (n: number) => `社区文章与活动（${n}）`,
    all: "全部视频",
    allNote: "按时间从新到旧",
    covered: "这期聊了什么",
    others: "其他嘉宾",
    newer: "上一位",
    older: "下一位",
    views: (n: string) => `${n}次观看`,
    missingTitle: "这个嘉宾页不存在",
    missingBody: "链接可能已经变了，可以到全部嘉宾里搜一下。",
    missingBack: "看全部嘉宾",
  },
  en: {
    back: "← All guests",
    episodes: (n: number) => `${n} video${n === 1 ? "" : "s"}`,
    introduced: "As introduced in the programmes",
    about: "About: ",
    quote: (q: string) => `Their words: ${q}`,
    members: "Members: ",
    memberOf: "Also appears with: ",
    separator: ", ",
    watch: "Watch the featured episode ↗",
    watchCircle: "Watch on Superlinear ↗",
    read: "Read the full transcript",
    readEnglish: "Read the full transcript",
    ask: "Ask Lizheng what they talked about ↗",
    askGroup: "Ask Lizheng what they talked about ↗",
    xiaohongshu: "Xiaohongshu ↗",
    playlist: "YouTube playlist ↗",
    community: (n: number) => `Community posts and events (${n})`,
    all: "All videos",
    allNote: "Newest first",
    covered: "What this conversation covers",
    others: "Other guests",
    newer: "Previous",
    older: "Next",
    views: (n: string) => `${n} views`,
    missingTitle: "This guest page doesn't exist",
    missingBody: "The link may have changed. Search the guest list instead.",
    missingBack: "See all guests",
  },
} as const;

/**
 * Lines from the catalog break at their own joints: after Chinese punctuation (Phrases), and a
 * short title stays whole after the " · " that follows the company (a bar marks the joint; the
 * no-break space keeps the gap). A long title wraps by its own punctuation or spaces.
 */
function phrased(text: string): string {
  return text.replace(/\|/g, "").replace(/ · (?=[^·]{1,16}$)/, " ·\u00a0|");
}

function formatViews(views: number | undefined | null, lang: "en" | "zh"): string | null {
  if (!views) return null;
  return views.toLocaleString(lang === "en" ? "en-US" : "zh-CN");
}

function formatDate(value: string | undefined, lang: "en" | "zh"): string | null {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return new Intl.DateTimeFormat(lang === "en" ? "en-US" : "zh-CN", {
    year: "numeric", month: lang === "en" ? "short" : "long", day: "numeric", timeZone: "UTC",
  }).format(date);
}

function PersonLinks({ people, lang }: { people: GuestPersonLink[]; lang: "en" | "zh" }) {
  return (
    <>
      {people.map((person, index) => {
        const label = lang === "en" && person.en_name ? person.en_name : person.name;
        return (
          <span key={`${person.name}-${index}`}>
            {index > 0 && COPY[lang].separator}
            {person.slug ? <Link href={withLanguage(`/guests/${person.slug}`, lang)}>{label}</Link> : label}
          </span>
        );
      })}
    </>
  );
}

function episodeMeta(episode: GuestEpisode, lang: "en" | "zh"): string {
  const views = formatViews(episode.viewCount, lang);
  return [formatDate(episode.publishedAt, lang), views && COPY[lang].views(views)].filter(Boolean).join(" · ");
}

function Neighbour({ guest, label, lang, side }: { guest: GuestProfile; label: string; lang: "en" | "zh"; side: "newer" | "older" }) {
  const name = lang === "en" && guest.guest_en_name ? guest.guest_en_name : guest.guest_name;
  return (
    <Link href={withLanguage(`/guests/${guest.slug}`, lang)} className={`lz-guest-neighbour is-${side}`}>
      <span>{label}</span>
      <strong>{name}</strong>
    </Link>
  );
}

export default function GuestDetail({ slug }: GuestDetailProps) {
  const { lang } = useLanguage();
  const copy = COPY[lang];
  const { guests } = useGuestDirectory();
  const profile = resolveGuestProfile(guests, slug);
  const orca = profile?.slug === liang;
  const englishEdition = !!profile && hasEnglishEdition(profile.slug) && lang === "en";
  const edition = englishEdition ? englishEditions[slug] : undefined;
  const guest = useMemo(() => profile && englishEdition ? englishGuest(profile) : profile, [profile, englishEdition]);
  const [reviewInsights, setReviewInsights] = useState<GuestInsight[]>([]);
  const insights = [
    ...getGuestEnglishInsights(slug),
    ...reviewInsights.filter(article => guest?.alias_slugs?.includes(article.guestSlug) || article.guestSlug === slug),
  ];

  useEffect(() => {
    if (!import.meta.env.DEV || !new URLSearchParams(window.location.search).has("insightReview")) return;
    const controller = new AbortController();
    fetch("/__review/guest-insights.json", { signal: controller.signal })
      .then(response => (response.ok ? response.json() : Promise.reject(new Error("Review unavailable"))))
      .then(data => setReviewInsights(data.articles || []))
      .catch(() => {});
    return () => controller.abort();
  }, []);

  useEffect(() => {
    if (!guest) return;
    const meta = getGuestPageMeta(guest, englishEdition);
    return applyPageSeo({ ...meta, type: guest.entity_type === "person" ? "profile" : "website", jsonLd: buildGuestStructuredData(guest, meta.description, englishEdition) });
  }, [guest, englishEdition]);

  if (!guest) {
    return (
      <GuestsLayout>
        <section className="lz-guests-stage">
          <div className="wrap">
              <Link href={withLanguage("/guests", lang)} className="lz-guest-back">{copy.back}</Link>
            <h1 className="lz-guests-title" style={{ marginTop: 18 }}>{copy.missingTitle}</h1>
            <p className="lz-guests-lede">{copy.missingBody}</p>
          </div>
        </section>
        <div className="lz-guests-body wrap">
          <Link href={withLanguage("/guests", lang)} className="lz-guest-link">{copy.missingBack}</Link>
        </div>
      </GuestsLayout>
    );
  }

  const name = lang === "en" && guest.guest_en_name ? guest.guest_en_name : guest.guest_name;
  const spelling = guestSpelling(guest);
  const otherName = orca && englishEdition ? "梁津晶" : lang === "zh" ? spelling?.name : guest.guest_name;
  const count = searchableChapterCount(guest);
  const introduceYC = guest.slug === "davin-dong" && lang === "zh";
  const featured = guest.primary_episode;
  const isCircle = featured.sourceType === "circle";
  // The whole conversation in words has its own static page, outside the app: a plain link.
  const textOf = (episode: GuestEpisode) => {
    if (!episode.videoId) return undefined;
    const [here, english] = [transcriptLinks[episode.videoId], englishTranscriptLinks[episode.videoId]];
    return lang === "en" ? english ?? here : here;
  };
  // A conversation held in English is read in English, whichever page it is opened from.
  const readLabel = (episode: GuestEpisode) =>
    lang === "zh" && episode.videoId && textOf(episode) === englishTranscriptLinks[episode.videoId] ? copy.readEnglish : copy.read;
  const featuredText = textOf(featured);
  const bio = lang === "en" ? guest.guest_bio_en : guest.guest_bio;
  const intro = guestIntro(guest);
  const years = guestYears(guest);
  // One programme is already shown whole in the stage; the list below would only repeat it.
  const only = guest.episodes.length === 1 ? guest.episodes[0] : null;
  const neighbours = guestNeighbours(guests, guest.slug);

  return (
    <GuestsLayout>
      <GuestHashTarget slug={guest.slug + lang} />
      <section className="lz-guests-stage lz-profile">
        <div className="wrap">
          <div className="lz-guest-nav">
            <Link href={withLanguage("/guests", lang)} className="lz-guest-back">{copy.back}</Link>
            {count > 0 && <a href="#find-chapters">{lang === "zh" ? `查找${count}个章节 ↓` : `Search ${count} chapters ↓`}</a>}
          </div>
          <div className="lz-guest-head">
            <div>
              <h1>{name}</h1>
              {/* Who this is comes first; what each programme said about them follows, with its year. */}
              {intro && <p className="lz-guest-introduction"><span>{copy.about}</span><Phrases text={phrased(intro)} /></p>}
              {otherName && !name.includes(otherName) && (
                <p className="lz-spelling">
                  {lang === "zh" && spelling?.pinyin && <span>拼音　</span>}
                  {introduceYC ? <>节目里也叫他YC。{otherName}</> : otherName}
                </p>
              )}
              <p className="lz-guest-facts">
                {orca && (englishEdition ? "Two interviews · " : "两场对谈 · ")}{copy.episodes(guest.episode_count)}{years ? ` · ${years}` : ""}
                {introduceYC && " · 另有2026年社区回顾"}
              </p>
              {!!guest.members?.length && <p className="lz-guest-members"><span>{copy.members}</span><PersonLinks people={guest.members} lang={lang} /></p>}
              {!!guest.member_of?.length && <p className="lz-guest-members"><span>{copy.memberOf}</span><PersonLinks people={guest.member_of} lang={lang} /></p>}
              {orca ? <OrcaOpening lang={lang} /> : edition ? <EnglishOpening guest={guest} interview={edition.interview} /> : lang === "zh" && <GuestOpening guest={guest} />}
              {!englishEdition && !!guest.introductions?.length && (
                <details id="guest-introductions" className="lz-guest-introductions" key={guest.slug}>
                  <summary className="lz-guest-introductions-label">{copy.introduced}</summary>
                  <ul>
                    {guest.introductions.slice(0, 4).map(item => (
                      <li key={item.url}>
                        <Phrases text={phrased(item.text)} />
                        <a {...ext(item.url)} title={copy.quote(item.quote)}>{introductionSource(item, lang)} ↗</a>
                      </li>
                    ))}
                  </ul>
                </details>
              )}
              {bio && <p id={orca ? "guest-profile" : undefined} className="lz-guest-bio">{bio}</p>}
              <div className="lz-guest-actions">
                <a className="lz-guest-watch" {...ext(featured.url)}>
                  {isCircle ? copy.watchCircle : copy.watch}
                </a>
                {featuredText && <a className="lz-guest-read" href={featuredText}>{readLabel(featured)}</a>}
                <a className="lz-guest-ask" {...ext(guestAskLink(guest))}>{guest.entity_type === "group" ? copy.askGroup : copy.ask}</a>
              </div>
              {!!(guest.xiaohongshu_url || guest.linkedin_url || guest.youtube_playlist_url || guest.community_resources?.length) && (
                <p className="lz-guest-links">
                  {guest.xiaohongshu_url && <a {...ext(guest.xiaohongshu_url)}>{copy.xiaohongshu}</a>}
                  {guest.linkedin_url && <a {...ext(guest.linkedin_url)}>LinkedIn ↗</a>}
                  {guest.youtube_playlist_url && <a {...ext(guest.youtube_playlist_url)}>{copy.playlist}</a>}
                  {!!guest.community_resources?.length && <a href="#community-resources">{copy.community(guest.community_resources.length)}</a>}
                </p>
              )}
            </div>
            <a id={only?.videoId ? `video-${only.videoId}` : undefined} className="lz-guest-featured" {...ext(featured.url)}>
              <img {...displayImage(featured.thumbnailUrl, "(max-width: 860px) 92vw, 430px")} alt={featured.title} width={640} height={360} />
              <span className="lz-guest-featured-title">{featured.title}</span>
              {episodeMeta(featured, lang) && <span className="lz-guest-featured-meta">{episodeMeta(featured, lang)}</span>}
            </a>
          </div>
        </div>
      </section>

      {orca ? <OrcaProfile guest={guest} lang={lang} /> : edition ? <InterviewNotes guest={guest} notes={edition.interview} lang="en" /> : lang === "zh" && <GuestFeature guest={guest} key={guest.slug} />}
      <div className="lz-guests-body wrap">
        {lang === "zh" && <GuestReading guest={guest} />}
        {insights.map(article => (
          <section key={article.id} className="lz-guest-section"><GuestInsightCard article={article} /></section>
        ))}
        {only?.notes && (
          <section className="lz-guest-section">
            <h2>{copy.covered}</h2>
            <EpisodeNotesBlock guest={guest} episode={only} notes={only.notes} lang={lang} />
          </section>
        )}
        {!only && (
          <section className="lz-guest-section">
            <h2>{copy.all}</h2>
            <p className="lz-guest-section-note">{englishEdition ? (orca ? "Mandarin recordings with English chapter guides · Newest first" : "Recorded in English · Newest first") : copy.allNote}</p>
            <GuestChapterSearch guest={guest} lang={lang} />
            <ol className="lz-episodes">
              {guest.episodes.map(episode => (
                <li key={episode.url} id={episode.videoId ? `video-${episode.videoId}` : undefined}>
                  <a className="lz-episode" {...ext(episode.url)}>
                    <img {...displayImage(episode.thumbnailUrl, "(max-width: 640px) 36vw, 250px")} alt="" loading="lazy" width={352} height={198} />
                    <span>
                      <span className="lz-episode-meta">{episodeMeta(episode, lang)}</span>
                      <span className="lz-episode-title">{episode.title}</span>
                    </span>
                  </a>
                  {textOf(episode) && <a className="lz-episode-read" href={textOf(episode)}>{readLabel(episode)} →</a>}
                  {episode.notes && <EpisodeNotesBlock guest={guest} episode={episode} notes={episode.notes} lang={lang} />}
                </li>
              ))}
            </ol>
          </section>
        )}
        <GuestCommunityResources resources={guest.community_resources || []} lang={lang} />
        {(neighbours.newer || neighbours.older) && (
          <nav className="lz-guest-neighbours" aria-label={copy.others}>
            {neighbours.newer ? <Neighbour guest={neighbours.newer} label={copy.newer} lang={lang} side="newer" /> : <span />}
            {neighbours.older && <Neighbour guest={neighbours.older} label={copy.older} lang={lang} side="older" />}
          </nav>
        )}
      </div>
    </GuestsLayout>
  );
}

import { useEffect, useMemo, useRef, useState, type FormEvent, type ReactNode } from "react";
import { track } from "@vercel/analytics";
import type { Lang } from "@/contexts/LanguageContext";
import {
  askedAgo,
  discoveryLink,
  discoveryLists,
  discoveryView,
  likeState,
  readLikes,
  rememberLike,
  voteDiscovery,
  type DiscoveryCard,
  type DiscoveryLists,
  type DiscoveryView,
  type LikeMemory,
} from "@/lib/ask-discovery";
import { markUsage, startUsage, watchUsage } from "@/lib/ask-usage";
import { changedDiscoveryIds, watchDiscoveryLists } from "@shared/ask-discovery-refresh.js";
// What we tell people about public Q&A, shared with ask.lizheng.ai and the privacy policy (synced from ask-lizheng).
import { answerService, publicQaCopy } from "@shared/ask-public-qa.js";
import { plainText, publicDetail, sourceKind, type PublicSource } from "@shared/ask-public-page";
import { HOME_COPY, LINKS } from "./content";
import { Arrow, Phrases } from "./parts";
import { extNew } from "@/lib/outbound";

/*
 * 问问立正 on the homepage is a way in (2026-10-15; the owner chose it so that one asking page is kept,
 * not two): the question box and 别人在问什么. Asking, answers, sharing, the daily count and sign-in
 * all live on ask.lizheng.ai. The box opens that page with the question in the fragment (askPageUrl),
 * and the page sends it at once because it was opened from here (ask-lizheng src/home-question.js);
 * each question in the list opens its own page there.
 */

const COPY = {
  zh: {
    question: "你的问题",
    placeholder: "有什么你一直想弄明白的问题？",
    placeholderFind: "比如：想了解AI时代怎么学习，先读哪几篇？",
    hints: {
      ask: "问一个概念、一个判断，或一直没想通的地方。",
      find: "说一个话题，AI挑出最值得先读的文章和视频，说明各讲什么、从哪篇开始。",
    },
    where: "",
    send: "提问",
    full: "打开完整页面",
    examples: "选一个问题，再改成自己的",
    discoveryTitle: "别人在问什么",
    discoveryTotal: (n: number) => `已有${n}个公开问答`,
    discoveryCount: (n: number) => `${n}次类似提问`,
    discoveryOften: "常被问到",
    discoveryMore: "看更多问题",
    discoveryExpand: (n: number) => `再看${n}个问题`,
    discoveryViews: ["最近问", "最常问"],
    discoveryHelpful: "有帮助",
    discoveryHelpfulCount: (n: number) => `有帮助，${n}人`,
    discoveryUnlike: "取消",
    privacy: "说明",
    modes: ["想明白", "从哪读起"],
    modesLabel: "这次想怎样使用",
    viewsLabel: "怎样看这些问题",
  },
  en: {
    question: "Your question",
    placeholder: "What would you like to understand?",
    placeholderFind: "For example: what should I read first about learning in the AI era?",
    hints: {
      ask: "Ask about an idea, a judgment, or something you haven’t worked out.",
      find: "Name a topic. AI picks the essays and talks worth reading first, says what each covers and where to start.",
    },
    // The asking page is in Chinese; a question in English is answered all the same.
    where: "Your question opens on ask.lizheng.ai, which is in Chinese. You can ask in English.",
    send: "Ask",
    full: "Open full page",
    examples: "Choose a question, then make it yours",
    discoveryTitle: "What others are asking",
    discoveryTotal: (n: number) => `${n} public Q&As`,
    discoveryCount: (n: number) => `${n} similar questions`,
    discoveryOften: "Often asked",
    discoveryMore: "See more questions",
    discoveryExpand: (n: number) => `Show ${n} more`,
    discoveryViews: ["Newest", "Most asked"],
    discoveryHelpful: "Helpful",
    discoveryHelpfulCount: (n: number) => `Helpful, ${n}`,
    discoveryUnlike: "Undo",
    privacy: "Details",
    modes: ["Understand", "What to read first"],
    modesLabel: "How you want to use this",
    viewsLabel: "How to see these questions",
  },
};
// 想明白 explains (understand); 从哪读起 picks what to read first (find). With the situation, on
// ask.lizheng.ai.
const MODES = ["ask", "find"] as const;
type Mode = (typeof MODES)[number];
// Show one complete Q&A, then open the remaining questions up to the old limit.
const DISCOVERY_OPEN = 8;

/** ask.lizheng.ai with the question in the fragment, which no server sees (ask-lizheng src/home-question.js). */
export function askPageUrl(question: string, mode: Mode) {
  return `${LINKS.askLizheng}#q=${encodeURIComponent(question.trim())}${mode === "find" ? "&mode=find" : ""}`;
}

// Only the currently featured answer needs a source. Read its public detail
// as it approaches the viewport. A delayed response must never cite a different
// question or a previous revision. The summary itself links to the full answer.
function AnswerSource({ id, revision }: { id: string; revision: number }) {
  const slot = useRef<HTMLDivElement>(null);
  const [source, setSource] = useState<PublicSource | null>(null);
  useEffect(() => {
    const el = slot.current;
    if (!el) return;
    const controller = new AbortController();
    const load = async () => {
      try {
        const result = await fetch(`/api/ask-lizheng/discovery/detail?public_id=${id}`, {
          credentials: "omit",
          signal: controller.signal,
        });
        if (!result.ok) return;
        const data = publicDetail(await result.json());
        if (
          controller.signal.aborted ||
          data?.public_id !== id ||
          data.revision !== revision ||
          data.answer.status !== "answered"
        ) return;
        const cited = data.answer.sections.flatMap(section => section.source_ids);
        const links = data.answer.sources;
        const first = cited
          .map(key => links.find(item => item.id === key))
          .find(item => item && item.source_visibility !== "members-only");
        if (first) setSource(first);
      } catch {
        // The discovery link still opens the answer and all of its references.
      }
    };
    if (!("IntersectionObserver" in window)) {
      void load();
      return () => controller.abort();
    }
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry?.isIntersecting) return;
      observer.disconnect();
      void load();
    }, { rootMargin: "500px" });
    observer.observe(el);
    return () => { observer.disconnect(); controller.abort(); };
  }, [id, revision]);

  return (
    <div ref={slot} className="ask-source">
      {source && (
        <a className="ask-reference" title={sourceKind(source)} {...extNew(source.url)}>
          <span>回答中引用的资料</span> {source.title}&nbsp;<Arrow />
        </a>
      )}
    </div>
  );
}

export default function AskLizheng({ lang, children, example }: { lang: Lang; children?: ReactNode; example: ReactNode }) {
  const t = HOME_COPY[lang].ask;
  const c = COPY[lang];
  const [question, setQuestion] = useState("");
  const [mode, setMode] = useState<Mode>("ask");
  const input = useRef<HTMLTextAreaElement>(null);
  // How the question box was last filled, sent with the hand-over: typed or example.
  const questionFrom = useRef("typed");
  // Which service writes the answers, named in 说明 (/api/meta). Read once someone starts a
  // question or opens 说明, which also wakes the answer service before the question arrives there.
  const [services, setServices] = useState({ model: "" });
  const warmed = useRef(false);
  const warm = () => {
    if (warmed.current) return;
    warmed.current = true;
    void fetch("/api/ask-lizheng/meta", { cache: "no-store", credentials: "omit", signal: AbortSignal.timeout(30_000) })
      .then(response => (response.ok ? response.json() : null))
      .then(value => {
        if (value) setServices({ model: typeof value.model === "string" ? value.model : "" });
      })
      .catch(() => {});
  };
  // The page's own voice; the situation is not kept (since 2026-10-04), and is only offered on ask.lizheng.ai.
  const qa = publicQaCopy(lang, { owner: "我", self: "我", answerer: answerService(services.model), contextKept: false });

  // Real questions others asked, published from Ops: 最近问 and 最常问, the same lists for everyone;
  // shown on the Chinese page in place of the examples. 最近问 comes first, here as on ask.lizheng.ai
  // (2026-11-10, the user: open on the newest, not the most asked; from 2026-10-12 until then 最常问
  // came first), unless nobody has asked yet and only the common questions written fresh exist. The
  // list starts with one full example. 再看N个 opens up to eight here, and only then 看更多问题
  // leads to the whole list on ask.lizheng.ai.
  const [questionLists, setQuestionLists] = useState<DiscoveryLists | null>(null);
  const listsNow = useRef<DiscoveryLists | null>(null), pendingLists = useRef<DiscoveryLists | null>(null);
  const listWatcher = useRef<ReturnType<typeof watchDiscoveryLists> | null>(null);
  const [listsPending, setListsPending] = useState(false);
  const [discoveryTab, setDiscoveryTab] = useState<DiscoveryView>("recent");
  const firstLists = useRef(true);
  const [discoveryOpen, setDiscoveryOpen] = useState(false);
  const discoveryShown = useMemo(() => (questionLists ? discoveryView(questionLists, discoveryTab) : []), [questionLists, discoveryTab]);
  // Choose a complete question without cutting off long public submissions.
  // Keep the other rows in their original order, including any we skipped.
  const page = discoveryShown.slice(0, DISCOVERY_OPEN);
  const featured = page.find(item => item.question.length <= 90 && item.summary.trim() && item.summary.length <= 180);
  const otherCards = page.filter(item => item !== featured);
  const discoveryCards = [...(featured ? [featured] : []), ...(discoveryOpen ? otherCards : [])];
  const discoveryHidden = discoveryOpen ? 0 : otherCards.length;
  // Opened and still more in the list: link to the whole list on ask.lizheng.ai.
  const discoveryMore = discoveryHidden === 0 && discoveryShown.length > discoveryCards.length;
  // Chinese page: loading until the list arrives, then ready; none when it cannot be read or takes
  // past eight seconds, and only then the examples show in its place.
  const [discoveryState, setDiscoveryState] = useState<"loading" | "ready" | "none">(lang === "zh" ? "loading" : "none");
  const [publicTotal, setPublicTotal] = useState<number | null>(null);
  const discoveryList = useRef<HTMLDivElement>(null);
  const hasDiscovery = lang === "zh" && discoveryCards.length > 0;
  // Likes: what this browser liked (kept on this device), and the votes on their way, shown at once.
  const [likes, setLikes] = useState<LikeMemory>(readLikes);
  const [voting, setVoting] = useState<Record<string, { voted: boolean; likes: number }>>({});
  const votingNow = useRef(new Set<string>());

  // Anonymous usage of this page view for the owner's dashboard (lib/ask-usage): reading time, scroll
  // depth, whether this section and its list were seen, and which questions were opened. A question
  // is counted where it is asked, on ask.lizheng.ai, so it is never counted twice.
  useEffect(() => {
    const stop = startUsage("home");
    watchUsage(document.getElementById("ask-lizheng"), "h_seen");
    return stop;
  }, []);
  useEffect(() => {
    if (!hasDiscovery) return;
    markUsage("d_shown");
    watchUsage(discoveryList.current, "d_seen");
  }, [hasDiscovery]);
  const applyLists = (lists: DiscoveryLists) => {
    if (firstLists.current && (lists.recent.length || lists.frequent.length)) {
      firstLists.current = false;
      // Until someone has asked, the common questions written fresh are all there is.
      if (!discoveryView(lists, "recent").length) setDiscoveryTab("frequent");
    }
    listsNow.current = lists;
    pendingLists.current = null;
    setListsPending(false);
    setPublicTotal(lists.total);
    setQuestionLists(lists);
    setDiscoveryState(lists.recent.length || lists.frequent.length ? "ready" : "none");
  };
  const receiveLists = useRef<(lists: DiscoveryLists, context: { manual: boolean }) => void>(() => {});
  receiveLists.current = (lists, { manual }) => {
    const top = discoveryList.current?.getBoundingClientRect().top;
    if (!manual && listsNow.current && top !== undefined && top < window.innerHeight && !changedDiscoveryIds(discoveryCards, lists).size && JSON.stringify(listsNow.current) !== JSON.stringify(lists)) {
      pendingLists.current = lists;
      setListsPending(true);
    } else applyLists(lists);
  };
  useEffect(() => {
    if (lang !== "zh") { setDiscoveryState("none"); return; }
    setDiscoveryState(state => (state === "ready" ? state : "loading"));
    const watcher = watchDiscoveryLists({read: discoveryLists,
      onLists: (lists, context) => receiveLists.current(lists, context),
      onUnavailable: () => { if (!listsNow.current) setDiscoveryState("none"); },
    });
    listWatcher.current = watcher;
    return () => { watcher.stop(); listWatcher.current = null; };
  }, [lang]);
  const refreshLists = () => {
    if (pendingLists.current) applyLists(pendingLists.current);
    else listWatcher.current?.refresh();
  };

  // The question goes to ask.lizheng.ai in a new tab, as every other way out of this page does, and
  // leaves the box, so coming back and pressing 提问 again does not ask it twice; where a browser
  // opens no new tab (some in-app browsers), in this one.
  function submit(event?: FormEvent) {
    event?.preventDefault();
    const text = question.trim();
    if (!text) return;
    track("Ask Handoff", { surface: "home", from: questionFrom.current });
    const url = askPageUrl(text, mode);
    const page = window.open(url, "_blank");
    if (page) {
      page.opener = null;
      setQuestion("");
    } else window.location.assign(url);
    questionFrom.current = "typed";
  }
  function prefill(value: string) {
    questionFrom.current = "example";
    setQuestion(value);
    input.current?.focus();
  }
  const showTab = (view: DiscoveryView) => {
    refreshLists();
    if (view === discoveryTab) return;
    setDiscoveryTab(view);
    setDiscoveryOpen(false);
    track("Ask Discovery Sort", { surface: "home", sort: view });
  };
  const likeOf = (card: DiscoveryCard) => voting[card.public_id] || likeState(likes, card.public_id, card.likes);
  // Anyone may like, counted by browser. A like shows at once; if it does not go through, it goes back.
  const likeCard = async (card: DiscoveryCard) => {
    const id = card.public_id;
    if (votingNow.current.has(id)) return;
    votingNow.current.add(id);
    const shown = likeOf(card), vote = !shown.voted;
    setVoting(prev => ({ ...prev, [id]: { voted: vote, likes: Math.max(0, shown.likes + (vote ? 1 : -1)) } }));
    const result = await voteDiscovery(id, card.revision, vote);
    votingNow.current.delete(id);
    if (result) { setLikes(prev => rememberLike(prev, id, result)); track("Ask Discovery Vote", { surface: "home", vote }); }
    setVoting(prev => { const next = { ...prev }; delete next[id]; return next; });
  };
  // One question others asked: the question, which opens its own page on ask.lizheng.ai, and its like.
  // Picked for being asked often, the count of similar askings leads; otherwise the time does, and the
  // count, when it says more than this one question, sits below.
  const renderCard = (card: DiscoveryCard) => {
    const like = likeOf(card);
    const similar = card.similar_count ?? card.topic_question_count;
    const often = card.role === "common" && similar >= 2;
    return (
      <article key={card.public_id} className={card === featured ? "lz-ask-qcard is-featured" : "lz-ask-qcard"}>
        <div className="lz-ask-qcard-row">
          <a className="lz-ask-qcard-head" {...extNew(discoveryLink(card.public_id, card.share_url))}
            onClick={() => { markUsage("d_open"); track("Ask Discovery Open", { surface: "home", view: discoveryTab }); }}>
            {often ? (
              <small className="often">{c.discoveryCount(similar)}</small>
            ) : card.asked_at ? (
              <time className={Date.now() - Date.parse(card.asked_at) < 3600000 ? "fresh" : undefined} dateTime={card.asked_at}
                title={new Date(card.asked_at).toLocaleString("zh-CN", { dateStyle: "long", timeStyle: "short" })}>
                {askedAgo(card.asked_at)}
              </time>
            ) : (
              <small>{c.discoveryOften}</small>
            )}
            <b>{card.question}</b>
            {card === featured && <span className="ask-answer">{plainText(card.summary)} <Arrow /></span>}
            {!often && similar >= 2 && <span className="meta">{c.discoveryCount(similar)}</span>}
          </a>
          {/* A like, as Product Hunt and Reddit show one: an arrow over the count. */}
          <button type="button" className={like.voted ? "lz-ask-upvote on" : "lz-ask-upvote"} aria-pressed={like.voted}
            aria-label={like.likes > 0 ? c.discoveryHelpfulCount(like.likes) : c.discoveryHelpful}
            title={like.voted ? c.discoveryUnlike : c.discoveryHelpful} onClick={() => void likeCard(card)}>
            <span className="arrow" aria-hidden="true" />
            {like.likes > 0 && <span className="count">{like.likes}</span>}
          </button>
        </div>
        {card === featured && (
          <AnswerSource key={card.public_id + ":" + card.revision} id={card.public_id} revision={card.revision} />
        )}
      </article>
    );
  };

  // Where the questions others asked are shown, the line that says answers are public sits over
  // them; where they are not (the English page, or the list cannot be read), it stays under the box.
  const listShown = lang === "zh" && discoveryState !== "none";
  // The same words as by the box on ask.lizheng.ai, where the question is sent.
  // 说明 stays on the line of the notice's last sentence when that sentence is short, so it never
  // wraps to a line of its own.
  const lastSentence = qa.notice.match(/^(.*[。.!?！？]\s*)([^。.!?！？]+[。.!?！？]?)$/s);
  const keepTail = lastSentence && lastSentence[2].length <= 16;
  const about = (
    <details className="lz-ask-about" onToggle={event => { if ((event.currentTarget as HTMLDetailsElement).open) warm(); }}>
      <summary>
        {keepTail ? lastSentence[1] : qa.notice}
        <span className={keepTail ? "keep" : undefined}>
          {keepTail && lastSentence[2]}
          <span className="open">{c.privacy}</span>
        </span>
      </summary>
      <div className="notice-parts">
        <p><b>{qa.title}</b></p>
        {qa.about.map(text => <p key={text}>{text}</p>)}
      </div>
    </details>
  );

  return (
    <div className="lz-ask-native" id="ask-lizheng">
      <div className="lz-ask-native-head grain">
        <div className="eyebrow">{t.eyebrow}</div>
        <h2>{t.title}</h2>
      </div>
      {/* The box and 别人在问什么 sit side by side on wide screens. */}
      <div className="lz-ask-native-body">
        <div className="lz-ask-compose">
          <form onSubmit={submit} className="lz-ask-form">
            <div className="lz-ask-modes" role="group" aria-label={c.modesLabel}>
              {MODES.map((value, index) => (
                <button type="button" key={value} aria-pressed={mode === value} onClick={() => setMode(value)}>
                  {c.modes[index]}
                </button>
              ))}
            </div>
            <p className="lz-ask-mode-hint">{mode === "find" ? c.hints.find : c.hints.ask}</p>
            <label className="sr-only" htmlFor="home-ask-question">
              {c.question}
            </label>
            <textarea
              ref={input}
              id="home-ask-question"
              value={question}
              onChange={event => { setQuestion(event.target.value); if (!event.target.value.trim()) questionFrom.current = "typed"; }}
              onFocus={warm}
              maxLength={2000}
              rows={3}
              placeholder={mode === "find" ? c.placeholderFind : c.placeholder}
              onKeyDown={event => {
                if ((event.metaKey || event.ctrlKey) && event.key === "Enter" && !event.nativeEvent.isComposing) {
                  event.preventDefault();
                  submit();
                }
              }}
            />
            <div className="lz-ask-form-bottom">
              {c.where && <p className="lz-ask-where">{c.where}</p>}
              <button className="btn btn-green" disabled={!question.trim()} type="submit">
                {c.send}
              </button>
            </div>
          </form>
          {/* What this is and how much it answers from, then the way to the full page (立正, 2026-12-03:
              under the box, as the explanation of the box). */}
          <div className="lz-ask-explain">
            <p>
              <Phrases text={t.body} />
            </p>
            <a className="lz-link" {...extNew(LINKS.askLizheng)}>
              {c.full} <Arrow />
            </a>
          </div>
          {!listShown && <div className="lz-ask-meta">{about}</div>}
        </div>
        {listShown ? (
          <div className="lz-ask-discovery" ref={discoveryList}>
            <div className="lz-ask-discovery-head">
              <h3>{c.discoveryTitle}</h3>
              {/* The same two lists for everyone; 看更多问题 opens the one shown on ask.lizheng.ai. */}
              <div className="lz-ask-discovery-views" role="group" aria-label={c.viewsLabel}>
                {(["recent", "frequent"] as const).map((view, i) => (
                  <button key={view} type="button" aria-pressed={discoveryTab === view} onClick={() => showTab(view)}>{c.discoveryViews[i]}</button>
                ))}
              </div>
              {/* Over the questions, so a reader learns here that what is asked is public (立正, 2026-12-03). */}
              {about}
              {publicTotal && <p className="lz-ask-discovery-live">{c.discoveryTotal(publicTotal)}</p>}
              <button type="button" className="lz-ask-discovery-refresh" data-pending={listsPending || undefined} onClick={refreshLists}>
                <span aria-live="polite">{listsPending ? "有更新，点击查看" : "刷新列表"}</span>
              </button>
            </div>
            <div className="lz-ask-discovery-list" aria-busy={discoveryState === "loading"}>
              {/* While the questions load, the rows they will fill; never the examples first. */}
              {discoveryState === "loading" && <div className="lz-ask-qcard-placeholder" aria-hidden="true"><i /><b /></div>}
              {!featured && discoveryState === "ready" && example}
              {discoveryCards.map(renderCard)}
              {discoveryHidden > 0 && (
                <button type="button" className="lz-ask-discovery-more lz-ask-discovery-expand"
                  onClick={() => {
                    setDiscoveryOpen(true);
                    // The button goes away; focus moves to the first question it opened.
                    requestAnimationFrame(() => discoveryList.current
                      ?.querySelectorAll<HTMLElement>(".lz-ask-discovery-list > .lz-ask-qcard > .lz-ask-qcard-row > .lz-ask-qcard-head")[featured ? 1 : 0]
                      ?.focus());
                    track("Ask Discovery Expand", { surface: "home", view: discoveryTab });
                  }}>
                  {c.discoveryExpand(discoveryHidden)}
                </button>
              )}
              {discoveryMore && (
                <a className="lz-ask-discovery-more" {...extNew(`${LINKS.askLizheng}#${discoveryTab}`)}
                  onClick={() => { markUsage("d_more"); track("Ask Discovery More", { surface: "home", view: discoveryTab }); }}>{c.discoveryMore} <Arrow /></a>
              )}
            </div>
          </div>
        ) : (
          <div className="lz-ask-starters">
            {example}
            <details className="ask-starter-list">
              <summary>{c.examples}</summary>
              {t.examples.map(value => (
                <button key={value} type="button" onClick={() => prefill(value)}>
                  {value}
                </button>
              ))}
            </details>
          </div>
        )}
        {children}
      </div>
    </div>
  );
}

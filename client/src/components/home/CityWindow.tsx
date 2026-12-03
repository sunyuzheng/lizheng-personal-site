import type { Lang } from "@/contexts/LanguageContext";
import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
  type Ref,
} from "react";
import type { Community } from "../../../community-app/data";
import type { CityWindow as WindowHandle } from "../../../community-app/embed";
import { findMembers, normalizeName } from "../../../community-app/find";
import CityField from "./CityField";
import { LINKS, type CityCopy, type WindowCopy } from "./content";
import { Arrow, Phrases } from "./parts";

/**
 * The community section's window onto city.lizheng.ai: the city of
 * connections itself, seen at an angle and turning slowly, so the homepage
 * shows what is behind the door instead of describing it. Pointing at a light
 * lights up that person's lines and shows their card: when they joined, their
 * posts and comments, and how many people they are in touch with. A click or
 * tap keeps the card open, with their profile and the way into the full page,
 * focused on them. The search box also meets someone at random (while it is
 * empty, at its right end, or Enter); both open cards the same way. A
 * sideways drag turns the city (embed.ts). Where
 * the browser cannot draw it (no WebGL2) or the data does not load, the
 * section falls back to the dot map (CityField).
 *
 * Left alone, the homepage's skyline introduces its people one at a time
 * (skyline.ts): a window is rung and its member's name stands beside it, a
 * small plate that opens their card. It is how someone who gives the picture
 * five seconds sees that every window is a person and can be opened.
 *
 * The drawing code and data load only when the section nears the screen.
 *
 * `embed` is the same window alone, for city.lizheng.ai/window (which other
 * pages embed): no caption or calls to action, and its links open in a new
 * tab. `onReady` says when the city is drawn, or the dot map is shown instead.
 */

interface Card {
  member: number;
  /** Where the member's light is on the canvas, in CSS pixels. */
  x: number;
  y: number;
  /** Kept open by a click, a tap, search or "meet someone"; otherwise it follows the pointer. */
  open: boolean;
}

interface Links {
  page: (lang: Lang, uid?: string) => string;
  profile: (uid: string) => string;
}

// The card keeps this far from its light and from the frame's edges.
const GAP = 14;
const EDGE = 8;
// A name the city puts beside a window keeps clear of the ring around it.
const GUEST_GAP = 20;

/** Someone the city is introducing: where their window is on the canvas (CSS pixels). */
interface Guest {
  member: number;
  x: number;
  y: number;
  /** The introduction is over: the name is fading. */
  leaving: boolean;
}

// Embedded in another page, the ways on open in a new tab instead of inside the frame.
const NEW_TAB = { target: "_blank", rel: "noopener noreferrer" } as const;

// The prerender has no layout; measuring only makes sense in the browser.
const useBrowserLayoutEffect =
  typeof window === "undefined" ? useEffect : useLayoutEffect;

function formatDate(value: string, lang: Lang) {
  const date = new Date(`${value}T00:00:00Z`);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat(lang === "en" ? "en-US" : "zh-CN", {
    year: "numeric",
    month: "long",
    day: "numeric",
    timeZone: "UTC",
  }).format(date);
}

/** "Joined in March 2025", from the months since the community opened. */
function joinedText(data: Community, member: number, copy: CityCopy) {
  const month =
    data.startYear * 12 +
    data.startMonth -
    1 +
    Math.max(0, data.joined[member]);
  return copy.joined(Math.floor(month / 12), (month % 12) + 1);
}

function supportsWebGL2() {
  try {
    return !!document.createElement("canvas").getContext("webgl2");
  } catch {
    return false;
  }
}

export default function CityWindow({
  lang,
  copy,
  view,
  join,
  embed = false,
  onReady,
}: {
  lang: Lang;
  /** The dot map's words: its fallback, search, and the card's figures. */
  copy: CityCopy;
  view: WindowCopy;
  /** The section's join button, shown beside the caption. */
  join?: ReactNode;
  /** Alone in a frame another page embeds: no caption, links in a new tab. */
  embed?: boolean;
  /** The city is drawn (or the dot map shown in its place). */
  onReady?: () => void;
}) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const findRef = useRef<HTMLDivElement>(null);
  const handleRef = useRef<WindowHandle | null>(null);
  const [mode, setMode] = useState<"window" | "fallback">("window");
  const [data, setData] = useState<Community | null>(null);
  const [links, setLinks] = useState<Links | null>(null);
  const [card, setCard] = useState<Card | null>(null);
  const [guest, setGuest] = useState<Guest | null>(null);
  const guestRef = useRef<HTMLButtonElement>(null);
  const guestTimer = useRef(0);
  const [query, setQuery] = useState("");
  const [listOpen, setListOpen] = useState(false);
  const [active, setActive] = useState(0);
  const listId = useId();
  const openRef = useRef(false);
  openRef.current = Boolean(card?.open);
  const readyRef = useRef(onReady);
  readyRef.current = onReady;

  // On a phone the member's card sits under the picture, not over it: it covers no window, and
  // the skyline can be dragged with someone chosen.
  const [docked, setDocked] = useState(false);
  // Whether the skyline can be magnified (it can on a phone), and how much further each way.
  const [zooming, setZooming] = useState({
    zoomable: false,
    canGrow: false,
    canShrink: false,
  });
  const dockedRef = useRef(false);
  dockedRef.current = docked;
  useEffect(() => {
    if (embed) return;
    const narrow = window.matchMedia("(max-width: 860px)");
    const update = () => setDocked(narrow.matches);
    update();
    narrow.addEventListener("change", update);
    return () => narrow.removeEventListener("change", update);
  }, [embed]);

  // Shows a member's card at their light: open, or following the pointer.
  // Only refs and state setters inside, so the window's callbacks can keep it.
  const showCard = useCallback((member: number, open: boolean) => {
    const handle = handleRef.current;
    if (!handle) return;
    handle.highlight(member, open);
    const at = member >= 0 ? handle.locate(member) : null;
    // A floating card needs its light on screen; a docked one does not (the view is still
    // gliding to a member found by name).
    setCard(
      member >= 0 && (at || dockedRef.current)
        ? { member, x: at?.[0] ?? 0, y: at?.[1] ?? 0, open }
        : null
    );
  }, []);
  const closeCard = useCallback(() => {
    handleRef.current?.highlight(-1);
    setCard(null);
  }, []);

  // Fetch the data and the drawing code once the page has settled, long before the section is
  // seen. Fetched only when the section came near, the city appeared about 1.2 seconds after
  // someone scrolled down to it on a phone (the data takes a second to arrive), which is long
  // enough to have scrolled on past it (Yuzheng, 2026-12-01).
  useEffect(() => {
    // The skyline is drawn on a 2D canvas; only the aerial window needs WebGL2.
    if (embed && !supportsWebGL2()) {
      setMode("fallback");
      return;
    }
    const wrap = wrapRef.current;
    if (!wrap) return;
    let cancelled = false;
    const load = async () => {
      // The drawing code alongside the data, not after it.
      void (
        embed
          ? import("../../../community-app/embed")
          : import("../../../community-app/skyline")
      ).catch(() => undefined);
      const source = await import("../../../community-app/source");
      const community = await source.loadCommunity();
      if (cancelled) return;
      if (!community) {
        setMode("fallback");
        return;
      }
      setLinks({ page: source.pageUrl, profile: source.profileUrl });
      setData(community);
    };
    let started = false;
    const start = () => {
      if (started) return;
      started = true;
      observer.disconnect();
      load().catch(() => !cancelled && setMode("fallback"));
    };
    // Coming near still starts it, for whoever gets here before the page has settled.
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) start();
      },
      { rootMargin: "1200px 0px" }
    );
    observer.observe(wrap);
    // Someone who has asked their browser to save data fetches it only by coming near.
    const saving = (
      navigator as Navigator & { connection?: { saveData?: boolean } }
    ).connection?.saveData;
    let idle = 0;
    let timer = 0;
    if (!saving) {
      if (typeof window.requestIdleCallback === "function")
        idle = window.requestIdleCallback(start, { timeout: 2500 });
      else timer = window.setTimeout(start, 1200);
    }
    return () => {
      cancelled = true;
      observer.disconnect();
      if (idle) window.cancelIdleCallback?.(idle);
      if (timer) window.clearTimeout(timer);
    };
  }, [embed]);

  // Draw the city once the data is here.
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!data || !canvas) return;
    let disposed = false;
    // The homepage shows the city as a skyline; the window other pages embed stays the aerial view.
    const drawing = embed
      ? import("../../../community-app/embed").then(m => m.mountCityWindow)
      : import("../../../community-app/skyline").then(m => m.mountSkyline);
    drawing
      .then(mount => {
        if (disposed) return;
        handleRef.current = mount({
          canvas,
          data,
          reducedMotion: window.matchMedia("(prefers-reduced-motion: reduce)")
            .matches,
          coarse: window.matchMedia("(pointer: coarse)").matches,
          // The window stops reporting the pointer while a card is open.
          onHover(member, x, y) {
            setCard(member >= 0 ? { member, x, y, open: false } : null);
          },
          onPick(member) {
            if (member >= 0) showCard(member, true);
            else closeCard();
          },
          // Turning the city moves the lights out from under an open card. A docked card is
          // not over the lights: it stays, and so do its member's lines.
          onTurn() {
            if (!dockedRef.current) closeCard();
          },
          docked: () => dockedRef.current,
          // The city introduces someone: their name beside their window, until the
          // introduction is over (it fades) or the visitor takes over (it goes).
          onGuest: embed
            ? undefined
            : (member, x, y, quick) => {
                window.clearTimeout(guestTimer.current);
                if (member >= 0) setGuest({ member, x, y, leaving: false });
                else if (quick) setGuest(null);
                else {
                  setGuest(current => current && { ...current, leaving: true });
                  guestTimer.current = window.setTimeout(
                    () => setGuest(null),
                    320
                  );
                }
              },
          hint: embed ? undefined : view.skyline.drag(data.startYear),
          beyond: count => view.skyline.beyond(count.toLocaleString("en-US")),
          onZoom: setZooming,
          month: view.skyline.month,
          onResize() {
            setCard(current => {
              const at = current && handleRef.current?.locate(current.member);
              if (current && at) return { ...current, x: at[0], y: at[1] };
              // A docked card does not depend on where its light is.
              return current && dockedRef.current ? current : null;
            });
            setGuest(current => {
              const at = current && handleRef.current?.locate(current.member);
              return current && at ? { ...current, x: at[0], y: at[1] } : null;
            });
          },
        });
        readyRef.current?.();
      })
      .catch(() => setMode("fallback"));
    return () => {
      disposed = true;
      window.clearTimeout(guestTimer.current);
      setGuest(null);
      handleRef.current?.destroy();
      handleRef.current = null;
    };
  }, [data, embed, view, showCard, closeCard]);

  // The introduced member's name: above their window, else below it, and inside the frame;
  // its stem points at the window wherever the plate had to move to.
  useBrowserLayoutEffect(() => {
    const element = guestRef.current;
    const wrap = wrapRef.current;
    if (!guest || !element || !wrap) return;
    const width = element.offsetWidth;
    const height = element.offsetHeight;
    const left = Math.max(
      EDGE,
      Math.min(guest.x - width / 2, wrap.clientWidth - width - EDGE)
    );
    const above = guest.y - GUEST_GAP - height;
    element.style.left = `${left}px`;
    element.style.top = `${above >= EDGE ? above : guest.y + GUEST_GAP}px`;
    element.dataset.side = above >= EDGE ? "above" : "below";
    element.style.setProperty(
      "--stem",
      `${Math.max(14, Math.min(guest.x - left, width - 14))}px`
    );
  }, [guest]);

  // Keep the card inside the frame: above its light, else below, else
  // against the edge farther from it. On the homepage the search box lies
  // over the map's top corner: a card that would land on it goes below its
  // light instead, or just under the box.
  useBrowserLayoutEffect(() => {
    const element = cardRef.current;
    const wrap = wrapRef.current;
    if (!card || !element || !wrap || docked) return;
    const width = element.offsetWidth;
    const height = element.offsetHeight;
    const room = wrap.clientHeight;
    const left = Math.max(
      EDGE,
      Math.min(card.x - width / 2, wrap.clientWidth - width - EDGE)
    );
    let top = card.y - GAP - height;
    if (top < EDGE) {
      top = card.y + GAP;
      if (top + height > room - EDGE)
        top = card.y > room / 2 ? EDGE : room - EDGE - height;
    }
    const find = findRef.current?.getBoundingClientRect();
    if (find?.width) {
      const frame = wrap.getBoundingClientRect();
      const boxTop = find.top - frame.top - EDGE;
      const boxBottom = find.bottom - frame.top + EDGE;
      const onBox =
        left < find.right - frame.left + EDGE &&
        left + width > find.left - frame.left - EDGE &&
        top < boxBottom &&
        top + height > boxTop;
      if (onBox) {
        const below = card.y + GAP;
        top =
          below >= boxBottom && below + height <= room - EDGE
            ? below
            : Math.min(boxBottom, room - EDGE - height);
      }
    }
    element.style.left = `${left}px`;
    element.style.top = `${top}px`;
  }, [card, docked]);

  // Escape closes an open card.
  useEffect(() => {
    if (!card?.open) return;
    const onKey = (event: globalThis.KeyboardEvent) => {
      if (event.key === "Escape" && !event.defaultPrevented) closeCard();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [card?.open, closeCard]);

  // Where the city cannot be drawn, the dot map is what is ready.
  useEffect(() => {
    if (mode === "fallback") readyRef.current?.();
  }, [mode]);

  // Search by name, among members whose card can link to them.
  const searchIndex = useMemo(
    () => data?.names.map(normalizeName) ?? [],
    [data]
  );
  const matches = useMemo(
    () =>
      data
        ? findMembers(data, searchIndex, query, {
            accept: member => !!data.linked[member],
          })
        : [],
    [query, searchIndex, data]
  );
  const showList = listOpen && query.trim() !== "";

  useEffect(() => setActive(0), [query]);

  // The highlighted search result shows its card; leaving the list without
  // choosing puts the preview away.
  useEffect(() => {
    if (!handleRef.current) return;
    const member = showList ? matches[active] : undefined;
    if (member !== undefined) showCard(member, false);
    else if (!openRef.current) closeCard();
  }, [showList, matches, active, showCard, closeCard]);

  // On a phone the search is under the picture, and typing scrolls the picture away. Once
  // someone is chosen the keyboard goes, and the picture comes back under the header, so the
  // view can be seen gliding to them.
  const bringCityBack = () => {
    if (!dockedRef.current) return;
    const focused = document.activeElement;
    if (focused instanceof HTMLElement && findRef.current?.contains(focused))
      focused.blur();
    window.setTimeout(() => {
      const field = wrapRef.current;
      if (!field) return;
      const box = field.getBoundingClientRect();
      const header = 72;
      if (box.top >= header && box.bottom <= window.innerHeight) return;
      window.scrollTo({
        top: window.scrollY + box.top - header,
        behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
          ? "auto"
          : "smooth",
      });
    }, 80);
  };

  // Picking someone empties the box, so it offers meeting someone at random
  // again, as on city.lizheng.ai.
  const choose = (member: number) => {
    setListOpen(false);
    setQuery("");
    showCard(member, true);
    bringCityBack();
  };

  const onFindKey = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      if (!matches.length) return;
      event.preventDefault();
      setListOpen(true);
      const step = event.key === "ArrowDown" ? 1 : -1;
      setActive(index => (index + step + matches.length) % matches.length);
    } else if (event.key === "Enter") {
      event.preventDefault();
      if (!query.trim()) meetRandom();
      else if (showList && matches[active] !== undefined)
        choose(matches[active]);
    } else if (event.key === "Escape") {
      if (showList) setListOpen(false);
      else if (query) setQuery("");
      else return;
      event.preventDefault();
    }
  };

  const meetRandom = () => {
    if (!data) return;
    for (let attempt = 0; attempt < 50; attempt++) {
      const member =
        data.ranked[Math.floor(Math.random() * data.ranked.length)];
      if (data.names[member] && data.linked[member]) {
        showCard(member, true);
        bringCityBack();
        return;
      }
    }
  };

  const map = lang === "en" ? LINKS.connectionsEn : LINKS.connections;

  if (mode === "fallback") {
    return (
      <CityField
        lang={lang}
        copy={copy}
        action={
          <div className="city-actions">
            <a className="lz-link" href={map}>
              {view.enter} <Arrow />
            </a>
            {join}
          </div>
        }
      />
    );
  }

  const count = data ? data.count.toLocaleString("en-US") : "";
  const connections = data ? data.linkCount.toLocaleString("en-US") : "";
  // The homepage shows the skyline; under it, what it is and what to do with it, then the way
  // to the full map. The window alone has no caption.
  const caption = data ? view.skyline.caption(count) : copy.fallbackCaption[0];
  const more = data ? view.skyline.more(connections) : view.enter;
  // While the data loads, the caption keeps the height of its longest
  // version (drawn invisibly by CSS), so the sections below never move.
  const reserve = {
    "data-lines": [
      view.skyline.caption("88,888"),
      view.skyline.more("888,888"),
    ].join("\n"),
    "data-note": view.updated(
      lang === "en" ? "September 28, 2026" : "2026年12月28日"
    ),
  };

  return (
    <div className="city-map city-window">
      <div
        className={data ? "city-tools" : "city-tools idle"}
        aria-hidden={data ? undefined : true}
      >
        <div ref={findRef} className="city-find">
          <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
            <circle
              cx="11"
              cy="11"
              r="7"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
            />
            <path
              d="M20 20l-4-4"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
            />
          </svg>
          <input
            type="search"
            value={query}
            placeholder={copy.find.placeholder}
            aria-label={copy.find.label}
            role="combobox"
            aria-autocomplete="list"
            aria-expanded={showList}
            aria-controls={listId}
            aria-activedescendant={
              showList && matches.length ? `${listId}-${active}` : undefined
            }
            autoComplete="off"
            spellCheck={false}
            disabled={!data}
            onChange={event => {
              setQuery(event.target.value);
              setListOpen(true);
            }}
            onFocus={() => setListOpen(true)}
            onBlur={() => setListOpen(false)}
            onKeyDown={onFindKey}
          />
          {!query && (
            <button
              type="button"
              className="city-random"
              onClick={meetRandom}
              aria-label={copy.randomLabel}
            >
              {copy.random}
            </button>
          )}
          {showList && (
            <ul id={listId} role="listbox" className="city-find-list">
              {matches.map((member, index) => (
                <li
                  key={member}
                  id={`${listId}-${index}`}
                  role="option"
                  aria-selected={index === active}
                  onMouseEnter={() => setActive(index)}
                  onMouseDown={event => event.preventDefault()}
                  onClick={() => choose(member)}
                >
                  <span>{data?.names[member]}</span>
                </li>
              ))}
              {!matches.length && (
                <li className="empty" role="option" aria-selected={false}>
                  {copy.find.empty(query.trim())}
                </li>
              )}
            </ul>
          )}
        </div>
      </div>
      <div ref={wrapRef} className="field">
        <canvas
          ref={canvasRef}
          className="dots"
          role="img"
          aria-label={
            !data
              ? copy.fallbackLabel
              : embed
                ? view.label(count, connections)
                : view.skyline.label(count, data.months)
          }
        />
        {card && data && links && !docked && (
          <>
            <span
              className="city-ring"
              aria-hidden="true"
              style={{ left: card.x, top: card.y }}
            />
            <MemberCard
              element={cardRef}
              embed={embed}
              lang={lang}
              data={data}
              links={links}
              card={card}
              copy={copy}
              view={view}
              onClose={closeCard}
            />
          </>
        )}
        {guest && data && !(card && (card.open || docked)) && (
          // Not in the reading order: the search box and "meet someone" open the same cards.
          <button
            // Each member's name makes its own entrance.
            key={guest.member}
            ref={guestRef}
            type="button"
            className={
              "city-guest" +
              (guest.leaving ? " leaving" : "") +
              // Set back while the visitor points at another window; still there to be opened.
              (card ? " aside" : "")
            }
            tabIndex={-1}
            aria-hidden="true"
            onClick={() => showCard(guest.member, true)}
            onPointerEnter={() => handleRef.current?.holdGuest?.(true)}
            onPointerLeave={() => handleRef.current?.holdGuest?.(false)}
          >
            <span className="who">
              {data.names[guest.member] || view.someone}
            </span>
            <span className="since">
              {joinedText(data, guest.member, copy)}
            </span>
            <svg width="7" height="11" viewBox="0 0 7 11" aria-hidden="true">
              <path
                d="M1 1l4.5 4.5L1 10"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </button>
        )}
        {!embed && docked && zooming.zoomable && (
          <div
            className="city-zoom"
            role="group"
            aria-label={view.skyline.zoom.label}
          >
            <button
              type="button"
              aria-label={view.skyline.zoom.smaller}
              disabled={!zooming.canShrink}
              onClick={() => handleRef.current?.zoomStep?.(-1)}
            >
              <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true">
                <path
                  d="M2 7h10"
                  stroke="currentColor"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                />
              </svg>
            </button>
            <button
              type="button"
              aria-label={view.skyline.zoom.larger}
              disabled={!zooming.canGrow}
              onClick={() => handleRef.current?.zoomStep?.(1)}
            >
              <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true">
                <path
                  d="M2 7h10M7 2v10"
                  stroke="currentColor"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                />
              </svg>
            </button>
            <button
              type="button"
              className="all"
              disabled={!zooming.canShrink}
              onClick={() => handleRef.current?.fitAll?.()}
            >
              {view.skyline.zoom.all}
            </button>
          </div>
        )}
        <a
          className="city-enter"
          href={map}
          {...(embed ? NEW_TAB : {})}
        >
          {view.enter} <span aria-hidden="true">→</span>
        </a>
      </div>
      {!embed && (
        <div className="city-caption">
          {/* Under the picture: what it is and what to do with it; on a phone, once someone
              is chosen, their card in its place. */}
          <div
            className={card && docked ? "city-legend chosen" : "city-legend"}
            aria-live="polite"
            {...reserve}
          >
            {card && data && links && docked ? (
              <MemberCard
                // Each member's card is its own element, so it makes its entrance again.
                key={card.member}
                docked
                embed={embed}
                lang={lang}
                data={data}
                links={links}
                card={card}
                copy={copy}
                view={view}
                onClose={closeCard}
              />
            ) : (
              <p>
                <Phrases text={caption} />
                <a className="lz-link city-more" href={map}>
                  {more} <Arrow />
                </a>
                {data && (
                  <small>
                    {view.updated(formatDate(data.generatedAt, lang))}
                  </small>
                )}
              </p>
            )}
          </div>
          <div className="city-actions">{join}</div>
        </div>
      )}
    </div>
  );
}

/**
 * A person's card: their name, when they joined, and their posts, comments
 * and connections (counts of zero left out). Open, it also leads to their
 * profile and into the city, focused on them.
 */
function MemberCard({
  element,
  docked = false,
  embed,
  lang,
  data,
  links,
  card,
  copy,
  view,
  onClose,
}: {
  element?: Ref<HTMLDivElement>;
  /** Under the picture, in the caption's place (a phone), instead of floating at the light. */
  docked?: boolean;
  embed: boolean;
  lang: Lang;
  data: Community;
  links: Links;
  card: Card;
  copy: CityCopy;
  view: WindowCopy;
  onClose: () => void;
}) {
  const { member, open } = card;
  const name = data.names[member] || view.someone;
  const uid = data.linked[member];
  const figures = (
    [
      [data.posts[member], copy.posts],
      [data.comments[member], copy.comments],
      [data.degree[member], view.linked],
    ] as const
  ).filter(([value]) => value > 0);

  return (
    <div
      ref={element}
      className={
        (docked ? "city-card docked" : "city-tip city-card") +
        (open ? " open" : "")
      }
      role={open && !docked ? "dialog" : undefined}
      aria-label={open ? name : undefined}
      aria-hidden={open ? undefined : true}
    >
      <span className="who">{name}</span>
      <span className="since">{joinedText(data, member, copy)}</span>
      {figures.length > 0 && (
        <span className="metrics">
          {figures.map(([value, label]) => (
            <span key={label(value)} className="metric">
              <b>{value.toLocaleString("en-US")}</b>
              <small>{label(value)}</small>
            </span>
          ))}
        </span>
      )}
      {open && uid ? (
        <span className="ways">
          <a
            href={links.profile(uid)}
            target="_blank"
            rel="noopener noreferrer"
          >
            {view.profile} <span aria-hidden="true">↗</span>
          </a>
          <a href={links.page(lang, uid)} {...(embed ? NEW_TAB : {})}>
            {view.explore} <span aria-hidden="true">→</span>
          </a>
        </span>
      ) : (
        !open && <span className="enter-hint">{view.hint}</span>
      )}
      {open && (
        <button
          type="button"
          className="close"
          aria-label={view.close}
          onClick={onClose}
        >
          <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true">
            <path
              d="M2 2l8 8M10 2l-8 8"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
            />
          </svg>
        </button>
      )}
    </div>
  );
}

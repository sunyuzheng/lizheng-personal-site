import { personHash } from "../../../community-app/pair-link";
import { showMapKey } from "../../../community-app/map-key";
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
  type RefObject,
} from "react";
import type { Community } from "../../../community-app/data";
import { CityGuest } from "./CityGuest";
import type {
  CityWindow as WindowHandle,
  SkylineGuest,
} from "../../../community-app/embed";
import { findMembers, normalizeName } from "../../../community-app/find";
import CityField from "./CityField";
import { projectWindows } from "@shared/project-windows";
import {
  memberLenses,
  activeMembers,
  memberHash,
  activitySummary,
  activityHint,
  type MemberLens,
} from "@shared/member-lenses";
import {
  WALL_BLOB_DIR,
  WALL_BLOB_ORIGIN,
  wallPictureUrl,
  type WallItem,
} from "@shared/project-wall";
import { LINKS, type CityCopy, type WindowCopy } from "./content";
import { Arrow } from "./parts";
import { ext, extNew } from "@/lib/outbound";

/**
 * The homepage loads the interactive map as it approaches. Its original
 * skyline stays visible through slow loads, and a failed request can be retried.
 * The name, arcs and map link all refer to the same member.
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
/** Half the ring drawn round a chosen light: a card beside the light stands clear of it. */
const RING = 8;
type Guest = SkylineGuest & { leaving: boolean };

// Embedded in another page, the ways on open in a new tab instead of inside the frame.

// The prerender has no layout; measuring only makes sense in the browser.
const useBrowserLayoutEffect =
  typeof window === "undefined" ? useEffect : useLayoutEffect;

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
  lens = "everyone",
  onLens,
  onProjects,
  hero,
  under,
}: {
  /**
   * On the homepage's first screen: the skyline alone, a member's name at a time, with this
   * caption (given the live member count once it is known) and the way to the full map. No
   * lenses or search, and a chosen member's card floats at their window on every screen.
   */
  hero?: (count: string | null) => ReactNode;
  /**
   * On the first screen: the page's opening sentence, above the picture. A member's card keeps
   * to the picture; one taller than the picture (a phone) rises out of it, never over this.
   */
  under?: RefObject<HTMLElement | null>;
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
  lens?: MemberLens;
  onLens?: (value: MemberLens) => void;
  onProjects?: (available: boolean) => void;
}) {
  const first = Boolean(hero);
  const keyRef = useRef<HTMLDialogElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const findRef = useRef<HTMLDivElement>(null);
  const handleRef = useRef<WindowHandle | null>(null);
  const [attempt, retry] = useState(0);
  const [mode, setMode] = useState<"window" | "fallback">("window");
  const [data, setData] = useState<Community | null>(null);
  const [items, setItems] = useState<WallItem[] | null>(null);
  const projects = useMemo(
    () =>
      data && items && mode === "window"
        ? projectWindows(data.linked, items, "makers")
        : null,
    [data, items, mode]
  );
  const activity = useMemo(
    () =>
      data && (lens === "posts" || lens === "comments")
        ? activeMembers(data, lens)
        : null,
    [data, lens]
  );
  const highlighted =
    lens === "makers" ? (projects?.authors ?? null) : activity;
  const allowed = useMemo(
    () => highlighted && new Set(highlighted),
    [highlighted]
  );
  const highlightedRef = useRef(highlighted);
  highlightedRef.current = highlighted;
  const [links, setLinks] = useState<Links | null>(null);
  const [card, setCard] = useState<Card | null>(null);
  const [paused, setPaused] = useState(false);
  const [guest, setGuest] = useState<Guest | null>(null);
  // The pause button must work during the light-up, before the name arrives.
  const [tourStarting, setTourStarting] = useState(false);
  const tourButton = useRef<HTMLButtonElement>(null);
  const guestButton = useRef<HTMLButtonElement>(null);
  const guestPressed = useRef(false);
  const mapEntry = useRef<HTMLAnchorElement>(null);
  // The first screen's caption on the water: it steps aside while a card stands on it.
  const heroCaption = useRef<HTMLDivElement>(null);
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
    if (embed || first) return;
    const narrow = window.matchMedia("(max-width: 860px)");
    const update = () => setDocked(narrow.matches);
    update();
    narrow.addEventListener("change", update);
    return () => narrow.removeEventListener("change", update);
  }, [embed, first]);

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

  useEffect(() => {
    onProjects?.(!!projects?.count);
  }, [projects, onProjects]);

  useEffect(() => {
    handleRef.current?.setAuthors?.(highlighted);
    setQuery("");
    setListOpen(false);
    setCard(null);
  }, [highlighted]);

  // Prepare the map one short scroll ahead. No graph request for a hero-only visit.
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
      if (!embed) {
        void import("../../../wall-app/data")
          .then(m => m.homeWall())
          .then(file => {
            if (file && !cancelled) setItems(file.items);
          })
          .catch(() => undefined); // No wall today: the city still works on its own.
      }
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
      { rootMargin: "550px 0px" }
    );
    // On the first screen the picture is already in view, as its poster. The members' data and
    // the drawing code wait until the page itself has loaded (his portrait, the type, the
    // poster), so the city never takes bandwidth from the first paint.
    let waiting = 0;
    const settled = () => {
      waiting = window.setTimeout(start, 120);
    };
    if (!first) observer.observe(wrap);
    else if (document.readyState === "complete") settled();
    else window.addEventListener("load", settled, { once: true });
    return () => {
      cancelled = true;
      window.clearTimeout(waiting);
      window.removeEventListener("load", settled);
      observer.disconnect();
    };
  }, [embed, attempt, first]);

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
        const hover = window.matchMedia("(hover: hover)");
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
          onCrossing: () => guestButton.current?.click(),
          introductions:
            !embed && tourButton.current
              ? {
                  toggle: tourButton.current,
                  onPause: setPaused,
                  en: lang === "en",
                  reading: () =>
                    Boolean(
                      guestPressed.current ||
                        mapEntry.current?.matches(":focus-visible,:active") ||
                        (hover.matches &&
                          mapEntry.current?.matches(":hover")) ||
                        guestButton.current?.matches(
                          ":focus-visible,:active"
                        ) ||
                        (hover.matches &&
                          guestButton.current?.matches(":hover")) ||
                        keyRef.current?.open ||
                        findRef.current?.contains(document.activeElement)
                    ),
                }
              : undefined,
          onGuest: embed
            ? undefined
            : (intro, quick) => {
                setTourStarting(false);
                guestPressed.current = false;
                window.clearTimeout(guestTimer.current);
                if (intro) setGuest({ ...intro, leaving: false });
                else if (quick) setGuest(null);
                else {
                  setGuest(current => current && { ...current, leaving: true });
                  guestTimer.current = window.setTimeout(
                    () => setGuest(null),
                    320
                  );
                }
              },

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
          },
        });
        setTourStarting(!embed);
        handleRef.current.setAuthors?.(highlightedRef.current);
        readyRef.current?.();
      })
      .catch(() => setMode("fallback"));
    return () => {
      disposed = true;
      window.clearTimeout(guestTimer.current);
      setGuest(null);
      setTourStarting(false);
      handleRef.current?.destroy();
      handleRef.current = null;
    };
  }, [data, embed, view, lang, showCard, closeCard]);

  // A tapped window can be near the very bottom of a phone. Scroll only
  // far enough to reveal the work, keeping the lit window in view.
  const picked = card?.open ? card.member : null;
  useEffect(() => {
    if (!docked || picked === null || !projects?.byMember.has(picked)) return;
    const timer = window.setTimeout(() => {
      const element = cardRef.current;
      if (!element) return;
      const first = element.querySelector(".member-projects a");
      const bottom = (first ?? element).getBoundingClientRect().bottom;
      if (bottom > window.innerHeight - 12)
        window.scrollBy({
          top: bottom - window.innerHeight + 12,
          behavior: window.matchMedia("(prefers-reduced-motion: reduce)")
            .matches
            ? "auto"
            : "smooth",
        });
    }, 100);
    return () => window.clearTimeout(timer);
  }, [docked, picked, projects]);

  // Keep floating cards inside the frame, clear of the embedded search box.
  useBrowserLayoutEffect(() => {
    const element = cardRef.current;
    const wrap = wrapRef.current;
    const note = heroCaption.current;
    if (note) note.style.visibility = "";
    if (!card || !element || !wrap || docked) return;
    // The last card may have been cut to fit; measure this one whole.
    element.style.maxHeight = "";
    element.style.overflowY = "";
    const width = element.offsetWidth;
    const height = element.offsetHeight;
    const room = wrap.clientHeight;
    let left = Math.max(
      EDGE,
      Math.min(card.x - width / 2, wrap.clientWidth - width - EDGE)
    );
    let top = card.y - GAP - height;
    if (first) {
      // On the first screen the picture is a band under the page's opening sentence, and a card
      // keeps to the band: over its light where there is room, otherwise beside the light, which
      // stays in view. A card taller than the band (a phone) stands on the band's foot and rises
      // out of it as far as the sentence, never over it; one taller still scrolls. On a phone
      // the band's top stands a little into the sentence's room, and there the sentence is the
      // ceiling for every card.
      const said = under?.current?.getBoundingClientRect().bottom;
      const below =
        said === undefined
          ? EDGE
          : said - wrap.getBoundingClientRect().top + GAP;
      const ceiling = wrap.clientWidth < 700 ? below : Math.min(EDGE, below);
      const roof = Math.max(EDGE, ceiling);
      if (top < roof) {
        const foot = room - EDGE - height;
        // Toward the nearer end of the shore first: most of a member's lines run the other way.
        const before = card.x - GAP - RING - width;
        const after = card.x + GAP + RING;
        const side = (
          card.x < wrap.clientWidth / 2 ? [before, after] : [after, before]
        ).find(x => x >= EDGE && x + width <= wrap.clientWidth - EDGE);
        if (side !== undefined) {
          left = side;
          top = card.y - height / 2;
        }
        const highest = foot >= roof ? roof : Math.max(ceiling, foot);
        top = Math.max(highest, Math.min(top, foot));
        if (foot < ceiling) {
          element.style.maxHeight = `${room - EDGE - ceiling}px`;
          element.style.overflowY = "auto";
        }
      }
    } else if (top < EDGE) {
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
    if (note) {
      const frame = wrap.getBoundingClientRect();
      const words = note.getBoundingClientRect();
      const x = frame.left + left;
      const y = frame.top + top;
      if (
        x < words.right + EDGE &&
        x + width > words.left - EDGE &&
        y < words.bottom &&
        y + element.offsetHeight > words.top - EDGE
      )
        note.style.visibility = "hidden";
    }
  }, [card, docked, projects, first, under]);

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
            accept: member =>
              !!data.linked[member] && (!allowed || allowed.has(member)),
          })
        : [],
    [query, searchIndex, data, allowed]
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

  // On a phone typing can scroll the picture away. Once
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
      if (
        cardRef.current?.classList.contains("with-projects") &&
        box.top >= header
      )
        return;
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
    if (highlighted) {
      if (highlighted.length) {
        const previous = card?.open ? highlighted.indexOf(card.member) : -1;
        for (let step = 1; step <= highlighted.length; step++) {
          const i = highlighted[(previous + step) % highlighted.length];
          if (data.names[i] && data.linked[i]) {
            choose(i);
            break;
          }
        }
      }
      return;
    }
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

  if (mode === "fallback" && (embed || data) && !first) {
    return (
      <CityField
        lang={lang}
        copy={copy}
        action={
          <div className="city-actions">
            <a className="lz-link" {...ext(map)}>
              {view.enter} <Arrow />
            </a>
            {join}
          </div>
        }
      />
    );
  }

  const en = lang === "en";
  const makers = lens === "makers";
  const next = makers
    ? en
      ? card?.open
        ? "Next maker"
        : "Meet a maker"
      : card?.open
        ? "下一位作者"
        : "看一位作者"
    : en
      ? card?.open
        ? "Next member"
        : "Meet someone"
      : card?.open
        ? "下一位成员"
        : "看一位成员";
  const find = makers
    ? en
      ? "Find a maker"
      : "搜索作者"
    : en
      ? "Find a member"
      : "搜索成员";
  const selection =
    highlighted && lens !== "everyone"
      ? activitySummary(lang, lens, highlighted.length, projects?.count)
      : "";
  const crossing =
    lens === "everyone" && guest && !guest.leaving && !card && data
      ? personHash(data.linked[guest.source.member]) +
        (paused ? "?paused=1" : "")
      : "";
  const selectedMap =
    map +
    (data && picked !== null && data.linked[picked]
      ? "#" + data.linked[picked]
      : crossing || memberHash(lens));
  const count = data ? data.count.toLocaleString("en-US") : "";
  const connections = data ? data.linkCount.toLocaleString("en-US") : "";
  // The homepage shows the skyline; under it, what it is and what to do with it, then the way
  // to the full map. The window alone has no caption.

  const [caption, explanation] = view.skyline.caption;
  const legend = data && onLens && (
    <button
      className="city-key"
      type="button"
      aria-haspopup="dialog"
      aria-controls="city-key-info"
      onClick={() => showMapKey(keyRef.current!, lang)}
    >
      {en ? "Legend" : "图例"}
    </button>
  );
  const reserve = { "data-lines": view.skyline.caption.join("") };
  return (
    <div className="city-map city-window">
      <div
        className={data ? "city-tools" : "city-tools idle"}
        hidden={mode === "fallback"}
        aria-hidden={data ? undefined : true}
      >
        {!embed && !first && (
          <div className="maker-panel" id="makers" tabIndex={-1}>
            {data && onLens && (
              <>
                <div
                  className="maker-lenses"
                  role="group"
                  aria-label={
                    en
                      ? "Highlight members by activity"
                      : "按参与方式点亮成员的窗"
                  }
                >
                  {memberLenses.map(option => (
                    <button
                      key={option.id}
                      type="button"
                      data-lens={option.id}
                      disabled={option.id === "makers" && !projects?.count}
                      aria-pressed={lens === option.id}
                      onClick={() => onLens(option.id)}
                    >
                      {option[lang]}
                    </button>
                  ))}
                </div>
                <div className="maker-instructions">
                  <div className="maker-guide" aria-live="polite">
                    {selection ? (
                      <>
                        <b>{selection}</b>
                        {!!highlighted?.length && (
                          <span>{activityHint(lang, lens)}</span>
                        )}
                      </>
                    ) : null}
                  </div>
                </div>
              </>
            )}
          </div>
        )}
        {!embed && (
          <div
            className="city-tour"
            hidden={
              !!(highlighted || card || (!guest && !tourStarting) || showList)
            }
          >
            <button
              ref={tourButton}
              className="tour-toggle"
              type="button"
              aria-label={en ? "Pause member slideshow" : "暂停成员轮播"}
            />
            <button
              type="button"
              onClick={() => handleRef.current?.nextGuest?.()}
            >
              {en ? "Next" : "换一位"}
            </button>
          </div>
        )}
        {!first && (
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
              placeholder={highlighted ? find : copy.find.placeholder}
              aria-label={highlighted ? find : copy.find.label}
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
            {!query && (embed || !!highlighted) && (
              <button
                type="button"
                className="city-random"
                onClick={meetRandom}
                disabled={highlighted?.length === 0}
                aria-label={highlighted ? next : copy.randomLabel}
              >
                {highlighted ? next : copy.random}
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
        )}
      </div>
      <div ref={wrapRef} className="field">
        <canvas
          ref={canvasRef}
          className="dots"
          data-poster={!embed ? "" : undefined}
          role="img"
          aria-label={
            !data
              ? embed
                ? copy.fallbackLabel
                : en
                  ? "Community skyline"
                  : "社区天际线"
              : embed
                ? view.label(count, connections)
                : selection || view.skyline.label(count, data.months)
          }
        />
        {!embed && <div className="arno-reflection" aria-hidden="true" />}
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
              projects={projects?.byMember.get(card.member)}
              copy={copy}
              view={view}
              onClose={closeCard}
            />
          </>
        )}
        {guest && data && !highlighted && !card && (
          <CityGuest
            key={guest.source.member}
            intro={guest}
            button={guestButton}
            pressed={guestPressed}
            data={data}
            lang={lang}
            open={member => showCard(member, true)}
            under={first ? under : undefined}
          />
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
              <svg
                width="14"
                height="14"
                viewBox="0 0 14 14"
                aria-hidden="true"
              >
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
              <svg
                width="14"
                height="14"
                viewBox="0 0 14 14"
                aria-hidden="true"
              >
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
        {embed && (
          <a className="city-enter" {...extNew(selectedMap)}>
            {view.enter} <span aria-hidden="true">→</span>
          </a>
        )}
      </div>
      {hero && (
        <div className="city-caption" ref={heroCaption}>
          {hero(data ? count : null)}
          {/* What to do with the city: open its map, or join it. */}
          <div className="hero-ways">
            <a
              className="lz-link city-map-entry"
              ref={mapEntry}
              {...ext(selectedMap)}
            >
              {view.enterShort ? (
                <>
                  <span className="entry-long">{view.enter}</span>
                  <span className="entry-short">{view.enterShort}</span>
                </>
              ) : (
                view.enter
              )}{" "}
              <Arrow />
            </a>
            {join}
          </div>
        </div>
      )}
      {!embed && !hero && (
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
                element={cardRef}
                docked
                embed={embed}
                lang={lang}
                data={data}
                links={links}
                card={card}
                projects={projects?.byMember.get(card.member)}
                copy={copy}
                view={view}
                onClose={closeCard}
              />
            ) : (
              <p>
                {data ? (
                  <>
                    {makers && (
                      <a className="lz-link" {...ext(map + "#projects")}>
                        {en ? "Open the project wall" : "打开项目墙"} <Arrow />
                      </a>
                    )}
                    <span
                      className="city-guide"
                      data-projects={makers || undefined}
                    >
                      {highlighted ? (
                        <>
                          {!makers && (
                            <span>
                              {en
                                ? "Highlighted windows match your filter."
                                : "亮起的窗是符合筛选的成员。"}
                            </span>
                          )}
                          {legend}
                        </>
                      ) : (
                        <>
                          <span>{caption}</span>
                          <span className="city-explanation">
                            {explanation}
                            {legend}
                          </span>
                        </>
                      )}
                    </span>
                  </>
                ) : mode === "fallback" ? (
                  <>
                    {en
                      ? "Member data unavailable. "
                      : "成员数据暂时无法加载。"}
                    <button
                      type="button"
                      className="city-retry"
                      onClick={() => {
                        setMode("window");
                        retry(n => n + 1);
                      }}
                    >
                      {en ? "Retry" : "重试"}
                    </button>
                  </>
                ) : (
                  view.skyline.caption.join("")
                )}
              </p>
            )}
          </div>
          <div className="city-actions">
            <a
              className="lz-link city-map-entry"
              ref={mapEntry}
              {...ext(selectedMap)}
            >
              <svg
                width="19"
                height="19"
                viewBox="0 0 20 20"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="m1.75 4 5.5-2 5.5 2 5.5-2v14l-5.5 2-5.5-2-5.5 2zM7.25 2v14m5.5-12v14" />
              </svg>
              {view.enter} <Arrow />
            </a>
            {join}
          </div>
          <dialog ref={keyRef} className="network-key" id="city-key-info" />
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
  projects,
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
  projects?: WallItem[];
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
        (open ? " open" : "") +
        (open && projects ? " with-projects" : "")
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
      {open && projects && (
        <div
          className="member-projects"
          aria-label={lang === "en" ? "Projects" : "作品"}
          role="group"
        >
          {projects.map(item => (
            <a key={item.id} href={`/wall/p/${item.s}`}>
              <img
                width={54}
                height={44}
                src={wallPictureUrl(
                  item,
                  "s",
                  WALL_BLOB_ORIGIN + "/" + WALL_BLOB_DIR
                )}
                alt=""
                loading="lazy"
                onError={e => {
                  e.currentTarget.style.visibility = "hidden";
                }}
              />
              <span>
                <strong>{item.n}</strong>
                <small>
                  {lang === "en" ? "View project" : "看作品"}
                  {item.c > 0 &&
                    (lang === "en"
                      ? ` · ${item.c} comments`
                      : ` · ${item.c} 条评论`)}{" "}
                  →
                </small>
              </span>
            </a>
          ))}
        </div>
      )}
      {open && uid ? (
        <span className="ways">
          <a {...extNew(links.profile(uid))}>
            {view.profile} <span aria-hidden="true">↗</span>
          </a>
          <a
            {...(embed
              ? extNew(links.page(lang, uid))
              : ext(links.page(lang, uid)))}
          >
            {view.explore} <span aria-hidden="true">→</span>
          </a>
        </span>
      ) : (
        !open && (
          <span className="enter-hint">
            {projects
              ? lang === "en"
                ? "Click to see their work"
                : `点开看 ${projects.length} 个作品`
              : view.hint}
          </span>
        )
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

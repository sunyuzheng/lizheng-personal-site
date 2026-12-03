import { prefersReducedMotion, scrollToSection } from "@/lib/scroll";
import {
  Fragment,
  useEffect,
  useLayoutEffect,
  useRef,
  type MouseEvent,
  type ReactNode,
} from "react";
import type { Inline } from "./content";

/**
 * A link that leaves the site. It opens in the tab the visitor is in, like any other link, so
 * Back returns them to the place they left (RouteScroll) in every browser, and in the in-app
 * browsers that have no tabs. These used to open a new tab; on a phone that reads as being
 * carried off with no way back (Yuzheng, 2026-12-02: 「跳走了，回不来」).
 */
export const EXTERNAL = {
  rel: "noopener noreferrer",
} as const;

/**
 * For a link inside something the visitor is in the middle of (a question being answered, the
 * city being explored): leaving in this tab could lose it, so these alone open a new one.
 */
export const NEW_TAB = {
  target: "_blank",
  rel: "noopener noreferrer",
} as const;

// The prerender has no layout; measuring only makes sense in the browser.
const useBrowserLayoutEffect =
  typeof window === "undefined" ? useEffect : useLayoutEffect;

/** Headings are authored as explicit lines; breaks stay where the design put them. */
export function Lines({ lines }: { lines: readonly string[] }) {
  return (
    <>
      {lines.map((line, index) => (
        <Fragment key={line}>
          {index > 0 && <br />}
          {line}
        </Fragment>
      ))}
    </>
  );
}

/**
 * Chinese titles break anywhere by default, which can split a word across
 * lines. Phrases keeps each phrase together: it breaks after Chinese
 * punctuation or at an explicit "|" in the copy. A phrase longer than the line
 * still wraps inside itself, so this never causes overflow. Punctuation that
 * opens the text stays outside the phrases, so it keeps to whatever precedes
 * it (an emphasis or a link) and never starts a line.
 */
export function Phrases({ text }: { text: string }) {
  const lead = text.match(/^[，：；、？！。]+/)?.[0] ?? "";
  const parts = text
    .slice(lead.length)
    .split("|")
    .flatMap(
      part => part.match(/[^，：；、？！。]+[，：；、？！。]*/g) ?? [part]
    );
  if (parts.length < 2) return <>{text.split("|").join("")}</>;
  return (
    <>
      {lead}
      {parts.map((part, index) => (
        <span key={index} className="phrase">
          {part}
        </span>
      ))}
    </>
  );
}

/**
 * A line of facts joined by middle dots: each fact keeps its dot, so a line never starts with one
 * and a fact (an ISBN, a title) is not split across two lines while it fits on one.
 */
export function Dotted({ text }: { text: string }) {
  const parts = text.split(" · ");
  return (
    <>
      {parts.map((part, index) => (
        <span key={index} className="phrase">
          {part}
          {index < parts.length - 1 ? " ·\u00a0" : ""}
        </span>
      ))}
    </>
  );
}

/** Inline copy; with `phrases`, its plain text keeps phrases together as Phrases does. */
export function RichText({
  value,
  phrases = false,
}: {
  value: readonly Inline[];
  phrases?: boolean;
}) {
  return (
    <>
      {value.map((part, index) => {
        if (typeof part === "string") {
          return (
            <Fragment key={index}>
              {phrases ? <Phrases text={part} /> : part}
            </Fragment>
          );
        }
        if ("strong" in part) return <b key={index}>{part.strong}</b>;
        return (
          <a key={index} href={part.href} {...EXTERNAL}>
            {part.link}
          </a>
        );
      })}
    </>
  );
}

/** An in-page link that scrolls smoothly and still works without JavaScript. */
export function SectionLink({
  to,
  className,
  children,
}: {
  to: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <a
      href={`#${to}`}
      className={className}
      onClick={event => {
        event.preventDefault();
        scrollToSection(to);
      }}
    >
      {children}
    </a>
  );
}

export function Arrow() {
  return <i aria-hidden="true">→</i>;
}

/**
 * A sentence of the story under the hero, in its lines: each line keeps its phrases whole
 * (Phrases). Over the career path each line starts on a line of its own; on paper below it the
 * lines run on as one sentence where the page is wide enough, and `spaced` puts a space between
 * them (English needs one, Chinese does not).
 */
export function StoryLines({
  lines,
  spaced = false,
}: {
  lines: readonly string[];
  spaced?: boolean;
}) {
  return (
    <>
      {lines.map((line, index) => (
        <Fragment key={line}>
          {spaced && index > 0 && " "}
          <span className="l">
            <Phrases text={line} />
          </span>
        </Fragment>
      ))}
    </>
  );
}

/**
 * Opens more in place and closes it again: a text link with a chevron (.lz-expand), saying what
 * will open. It names the fold it controls. `onIntent` hears someone going for it (pointing,
 * focusing, touching) before the click, for fetching what is about to be shown.
 */
export function Expand({
  open,
  controls,
  more,
  less,
  onToggle,
  onIntent,
}: {
  open: boolean;
  controls: string;
  more: string;
  less: string;
  onToggle: (event: MouseEvent<HTMLButtonElement>) => void;
  onIntent?: () => void;
}) {
  return (
    <button
      type="button"
      className="lz-expand"
      aria-expanded={open}
      aria-controls={controls}
      onClick={onToggle}
      onPointerEnter={onIntent}
      onFocus={onIntent}
      onTouchStart={onIntent}
    >
      {open ? less : more}
    </button>
  );
}

/**
 * What an Expand opens. It is always in the page (a search engine that renders the page reads
 * it); closed, it takes no room and cannot be seen, focused or read aloud. Opening
 * and closing it moves its height between nothing and its content's, measured here, then lets go
 * of the height again so the content can reflow when the window changes. It moves at once for
 * someone who has asked for less motion, or inside a part marked .at-once (Proof).
 */
export function Fold({
  id,
  open,
  children,
}: {
  id?: string;
  open: boolean;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const settled = useRef<boolean | null>(null);
  useBrowserLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    // The first time there is nothing to move from.
    if (settled.current === null || settled.current === open) {
      settled.current = open;
      return;
    }
    settled.current = open;
    const release = () => {
      el.style.height = "";
    };
    if (prefersReducedMotion() || el.closest(".at-once")) {
      release();
      return;
    }
    const full = el.scrollHeight;
    // Turned round halfway: carry on from where it has got to.
    const from = el.style.height
      ? el.getBoundingClientRect().height
      : open
        ? 0
        : full;
    el.style.transition = "none";
    el.style.height = `${from}px`;
    el.getBoundingClientRect();
    el.style.transition = "";
    el.style.height = `${open ? full : 0}px`;
    const ended = (event: TransitionEvent) => {
      if (event.target === el && event.propertyName === "height") finish();
    };
    // If the height never moves (nothing inside), no transition ends: let go anyway.
    const timer = window.setTimeout(() => finish(), 600);
    const finish = () => {
      window.clearTimeout(timer);
      el.removeEventListener("transitionend", ended);
      release();
    };
    el.addEventListener("transitionend", ended);
    return () => {
      window.clearTimeout(timer);
      el.removeEventListener("transitionend", ended);
    };
  }, [open]);
  return (
    <div ref={ref} id={id} className={open ? "fold open" : "fold"}>
      {children}
    </div>
  );
}

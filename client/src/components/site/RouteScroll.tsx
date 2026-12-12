import { useEffect } from "react";
import { useLocation } from "wouter";

/**
 * Where the page is scrolled to when a visitor arrives at it.
 *
 * Following a link starts the next page at its top, or at the section the link names. Coming
 * back (the browser's Back or Forward, or a reload) returns the visitor to the place they left:
 * the homepage is some ten screens long, and being sent to its top after a look at another page
 * reads as not being able to get back. This holds whether the page they return to was still in
 * memory or had to be loaded again (an in-app browser returning from another site).
 *
 * Each history entry is given a key (kept in history.state, which survives a reload) and the
 * place last seen on it is kept for the tab's session.
 */
const STORE = "lz:places";
const KEEP = 60;
// How long a returning visitor's place is held while the page grows back to its full height.
const HOLD_MS = 3000;

type Places = Record<string, number>;

function readPlaces(): Places {
  try {
    return JSON.parse(window.sessionStorage.getItem(STORE) ?? "{}") as Places;
  } catch {
    return {};
  }
}

function writePlace(key: string, y: number) {
  try {
    const places = readPlaces();
    delete places[key];
    places[key] = Math.round(y);
    const keys = Object.keys(places);
    for (const old of keys.slice(0, Math.max(0, keys.length - KEEP))) {
      delete places[old];
    }
    window.sessionStorage.setItem(STORE, JSON.stringify(places));
  } catch {
    // Private windows may refuse storage; the page then simply opens at its top.
  }
}

function entryKey(): string | null {
  const state = window.history.state as { lzPlace?: unknown } | null;
  return state && typeof state.lzPlace === "string" ? state.lzPlace : null;
}

function stampEntry(): string {
  const key = `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;
  const state = (window.history.state ?? {}) as Record<string, unknown>;
  window.history.replaceState({ ...state, lzPlace: key }, "");
  return key;
}

// While a place is being restored the page passes through other positions; none of them is
// where the visitor was.
let restoring = false;
let stopRestoring: (() => void) | null = null;

function restore(y: number) {
  stopRestoring?.();
  restoring = true;
  const started = performance.now();
  let frame = 0;
  let steady = 0;
  const inputs = ["wheel", "touchstart", "keydown", "pointerdown"] as const;
  const stop = () => {
    window.cancelAnimationFrame(frame);
    for (const type of inputs) window.removeEventListener(type, stop);
    restoring = false;
    stopRestoring = null;
  };
  const step = () => {
    if (Math.abs(window.scrollY - y) > 1) {
      window.scrollTo({ top: y, left: 0, behavior: "instant" });
      steady = 0;
    } else {
      steady += 1;
    }
    // Held for a few frames after arriving: chapters that mount late change the page's height.
    if (steady > 20 || performance.now() - started > HOLD_MS) {
      stop();
      return;
    }
    frame = window.requestAnimationFrame(step);
  };
  // The visitor's own scrolling always wins.
  for (const type of inputs) {
    window.addEventListener(type, stop, { passive: true, once: true });
  }
  stopRestoring = stop;
  frame = window.requestAnimationFrame(step);
}

export default function RouteScroll() {
  const [location] = useLocation();

  // Remember the place on the current entry as the visitor scrolls, and take charge of Back and
  // Forward before the page they lead to has rendered.
  useEffect(() => {
    let frame = 0;
    const remember = () => {
      if (restoring || frame) return;
      frame = window.requestAnimationFrame(() => {
        frame = 0;
        const key = entryKey();
        if (key && !restoring) writePlace(key, window.scrollY);
      });
    };
    const leave = () => {
      const key = entryKey();
      if (key && !restoring) writePlace(key, window.scrollY);
    };
    // A quick tap can navigate before the last scroll frame is recorded.
    // Save the outgoing entry before the router replaces history.state.
    const follow = (event: MouseEvent) => {
      if (!(event.target instanceof Element) || !event.target.closest("a[href]"))
        return;
      window.cancelAnimationFrame(frame);
      frame = 0;
      leave();
    };
    document.addEventListener("click", follow, true);
    // Back and Forward. Inside the site the router answers popstate with the page that was there;
    // from another site the browser may show the page it kept whole (Safari and Chrome both do).
    // Safari reports the top for a moment when it does, so the place saved on leaving is the one
    // to trust, and nothing seen in that moment may replace it.
    const returnToPlace = () => {
      const key = entryKey();
      const place = key ? readPlaces()[key] : undefined;
      if (place !== undefined) restore(place);
    };
    const shownAgain = (event: PageTransitionEvent) => {
      if (event.persisted) returnToPlace();
    };
    window.addEventListener("scroll", remember, { passive: true });
    window.addEventListener("pagehide", leave);
    window.addEventListener("popstate", returnToPlace);
    window.addEventListener("pageshow", shownAgain);
    return () => {
      window.cancelAnimationFrame(frame);
      document.removeEventListener("click", follow, true);
      window.removeEventListener("scroll", remember);
      window.removeEventListener("pagehide", leave);
      window.removeEventListener("popstate", returnToPlace);
      window.removeEventListener("pageshow", shownAgain);
      stopRestoring?.();
    };
  }, []);

  useEffect(() => {
    // Back or Forward within the site: the popstate handler above is already restoring.
    if (restoring) return;
    const key = entryKey();
    const place = key ? readPlaces()[key] : undefined;
    if (place !== undefined) {
      // An entry seen before, loaded again: a reload, or Back from another site.
      restore(place);
      return;
    }
    if (!key) stampEntry();
    // A new page. Wait for the destination DOM, then honor a section link when present.
    const frame = window.requestAnimationFrame(() => {
      const target = document.getElementById(window.location.hash.slice(1));
      if (target) {
        target.scrollIntoView({ block: "start", behavior: "auto" });
      } else {
        window.scrollTo({ top: 0, left: 0, behavior: "auto" });
      }
    });
    return () => window.cancelAnimationFrame(frame);
  }, [location]);

  return null;
}

import { outbound, pageKey } from "@shared/outbound";

/**
 * Every link in the app that leaves the site is written `<a {...ext(href)}>`: shared/outbound
 * decides whether the destination sees where the visitor came from and whether the address
 * carries utm parameters. A link that stays on the site passes through unchanged, so a list that
 * mixes both kinds needs no test of its own.
 */

// The prerender has no address bar: it names the route before it renders each page.
let prerenderPage: string | null = null;

export function setPrerenderRoute(route: string | null) {
  prerenderPage = route === null ? null : pageKey(route);
}

function page() {
  if (prerenderPage !== null) return prerenderPage;
  if (typeof window === "undefined") return "other";
  return pageKey(window.location.pathname, window.location.hostname);
}

/**
 * A link that leaves the site. It opens in the tab the visitor is in, like any other link, so
 * Back returns them to the place they left (RouteScroll) in every browser, and in the in-app
 * browsers that have no tabs. These used to open a new tab; on a phone that reads as being
 * carried off with no way back (Yuzheng, 2026-12-02: 「跳走了，回不来」).
 */
export function ext(href: string | undefined) {
  // A list whose entries may have no address of their own renders them as it did before.
  if (!href) return { href };
  return outbound(href, page());
}

/**
 * For a link inside something the visitor is in the middle of (a question being answered, the
 * city being explored): leaving in this tab could lose it, so these alone open a new one.
 */
export function extNew(href: string) {
  const link = outbound(href, page());
  return { href: link.href, rel: link.rel ?? "noopener", target: "_blank" as const };
}

/** The same decision for window.open: the address and the features to open it with. */
export function extWindow(href: string): [string, "_blank", string] {
  const link = outbound(href, page());
  return [
    link.href,
    "_blank",
    (link.rel ?? "noopener").split(" ").join(","),
  ];
}

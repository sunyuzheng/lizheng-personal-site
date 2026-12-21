/**
 * Links that leave lizheng.ai. Two questions are answered here and nowhere else.
 *
 * 1. Does the destination learn that the visitor came from this site? Every link used to say
 *    `noreferrer`, so the course site, the membership site and the community could not see the
 *    visitors this site sent them. A link to one of Yuzheng's own sites, or to a platform whose
 *    statistics he reads (YouTube, Substack, Maven), now sends the browser's referrer, which is
 *    this site's address without the page. A link to anyone else's site keeps `noreferrer`.
 * 2. Does the link carry utm parameters? Where a backend reads them: Circle (the community and
 *    its checkout), Maven, the shop, and his own sites on Vercel. They say which page of this
 *    site the visitor was on, never who the visitor is or which guest's page it was.
 *
 * Yuzheng, 2026-12-03: 「改。该放自动utm的也放」. Which hosts fall on which side and the names
 * of the parameters were chosen in carrying that out; docs/content-system.md lists them.
 */

/** His own sites: these may see where a visitor came from. A domain covers its subdomains. */
const OWN_DOMAINS = [
  "lizheng.ai",
  "superlinear.academy",
  "ai-builders.com",
  "ai-builders.space",
  "staysuperlinear.com",
  "makewhatlasts.com",
];

/** Platforms that show him where his viewers, readers and students came from. */
const STATS_DOMAINS = ["youtube.com", "youtu.be", "maven.com"];
const STATS_HOSTS = ["yuzheng.substack.com"];

/**
 * Hosts whose backends read utm parameters. Not the sign-in host (its addresses are not ours to
 * extend), not the other lizheng.ai hosts (one project, one set of statistics), and not YouTube
 * or Substack, which go by the referrer alone.
 */
const UTM_HOSTS = new Set([
  "ai-builders.com",
  "www.ai-builders.com",
  "superlinear.academy",
  "www.superlinear.academy",
  "stay.superlinear.academy",
  "staysuperlinear.com",
  "www.staysuperlinear.com",
  "makewhatlasts.com",
  "www.makewhatlasts.com",
  "shop.lizheng.ai",
  "maven.com",
  "www.maven.com",
]);

export const UTM_SOURCE = "lizheng.ai";
/** Not "referral": that word already means the member referral programme in his reports. */
export const UTM_MEDIUM = "website";
export const UTM_CAMPAIGN_PREFIX = "lizheng_";

/** First path segments that name a page; anything else is reported as "other". */
const PAGES: Record<string, string> = {
  topics: "topics",
  ideas: "ideas",
  about: "about",
  ask: "ask",
  book: "books",
  books: "books",
  collab: "collab",
  courses: "courses",
  decks: "decks",
  experiment: "experiment",
  "for-agents": "for_agents",
  "guest-intake": "guest_intake",
  guests: "guests",
  independent: "independent",
  podcast: "podcast",
  projects: "projects",
  wall: "projects",
  search: "search",
  speaker: "speaker",
  writing: "writing",
  zbs: "zbs",
};

/** Hosts that serve one page at their root, and hosts that are one page throughout. */
const HOST_ROOT_PAGES: Record<string, string> = {
  "speaker.lizheng.ai": "speaker",
  "podcast.lizheng.ai": "podcast",
};
const HOST_PAGES: Record<string, string> = {
  "city.lizheng.ai": "city",
  "ask.lizheng.ai": "ask",
};

/**
 * The page a link sits on, as it appears in utm_campaign: "home", "about", "guests" (every
 * guest's page alike), "home_en" for the English pages. Built from a fixed list, so nothing a
 * visitor typed into the address bar, and no token in a private address, can end up in a link.
 */
export function pageKey(pathname: string, hostname = ""): string {
  const segments = pathname.split("/").filter(Boolean);
  const english = segments[0] === "en";
  if (english) segments.shift();
  const first = (segments[0] ?? "").toLowerCase();
  const host = hostname.toLowerCase();
  const page =
    HOST_PAGES[host] ??
    (segments.length === 0
      ? (HOST_ROOT_PAGES[host] ?? "home")
      : (PAGES[first] ?? "other"));
  return english ? `${page}_en` : page;
}

function hostOf(href: string): string | null {
  if (!/^https?:\/\//i.test(href)) return null;
  try {
    return new URL(href).hostname.toLowerCase();
  } catch {
    return null;
  }
}

const within = (host: string, domain: string) =>
  host === domain || host.endsWith(`.${domain}`);

/** Whether the destination may see that the visitor came from this site. */
export function revealsSource(href: string): boolean {
  const host = hostOf(href);
  if (!host) return false;
  return (
    OWN_DOMAINS.some(domain => within(host, domain)) ||
    STATS_DOMAINS.some(domain => within(host, domain)) ||
    STATS_HOSTS.includes(host)
  );
}

/**
 * The address with this site's utm parameters, when its host reads them. An address that already
 * carries utm parameters keeps its own. The rest of the address is left exactly as written: other
 * parameters (a currency, an invitation code) and the #fragment are not re-encoded.
 */
export function tagged(href: string, page: string): string {
  const host = hostOf(href);
  if (!host || !UTM_HOSTS.has(host)) return href;
  const cut = href.indexOf("#");
  const base = cut < 0 ? href : href.slice(0, cut);
  const fragment = cut < 0 ? "" : href.slice(cut);
  const query = base.includes("?") ? base.slice(base.indexOf("?") + 1) : "";
  if (/(^|&)utm_[a-z]+=/i.test(query)) return href;
  const joint = !base.includes("?")
    ? "?"
    : base.endsWith("?") || base.endsWith("&")
      ? ""
      : "&";
  const campaign = UTM_CAMPAIGN_PREFIX + page.replace(/[^a-z0-9_]/gi, "");
  return `${base}${joint}utm_source=${UTM_SOURCE}&utm_medium=${UTM_MEDIUM}&utm_campaign=${campaign}${fragment}`;
}

/** The rel of a link that leaves the site; none for a link that stays (a path, a mailto). */
export function outboundRel(href: string): string | undefined {
  if (!hostOf(href)) return undefined;
  return revealsSource(href) ? "noopener" : "noopener noreferrer";
}

/** href and rel for a link on the page `page` (a pageKey). A link that stays on the site is returned as it came. */
export function outbound(
  href: string,
  page: string
): { href: string; rel?: string } {
  const rel = outboundRel(href);
  return rel ? { href: tagged(href, page), rel } : { href };
}

/** The same for pages written as strings of HTML: ` href="…" rel="…"`, already escaped. */
export function outboundAttrs(
  href: string,
  page: string,
  options: { newTab?: boolean } = {}
): string {
  const link = outbound(href, page);
  const escape = (value: string) =>
    value
      .replace(/&/g, "&amp;")
      .replace(/"/g, "&quot;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;");
  const rel = link.rel ?? (options.newTab ? "noopener" : "");
  return (
    ` href="${escape(link.href)}"` +
    (rel ? ` rel="${rel}"` : "") +
    (options.newTab ? ' target="_blank"' : "")
  );
}

/**
 * For a whole page written as a string of HTML (the generated article, deck, book and project
 * pages, the public answers): adds the utm parameters to every <a href> whose host reads them.
 * Only anchors are touched, so canonical addresses and structured data stay as they are.
 */
export function tagAnchors(html: string, page: string): string {
  return html.replace(
    /(<a\b[^>]*?\shref=")([^"]+)(")/g,
    (match, open: string, href: string, close: string) => {
      const raw = href.replace(/&amp;/g, "&");
      // An address written with other entities is left alone rather than re-escaped by guess.
      if (/&[#a-z0-9]+;/i.test(raw)) return match;
      const next = tagged(raw, page);
      return next === raw ? match : open + next.replace(/&/g, "&amp;") + close;
    }
  );
}

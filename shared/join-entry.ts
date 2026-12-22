/**
 * The way into the free community on the pages that are written as strings of HTML: the public
 * answers (/ask), the topics and 「立正的八个问题」, the decks, the Statsig articles, the book's
 * chapters and the projects. Each has a small header of its own, and most people reach them from
 * a search. Until 2026-12-21 only the project pages had a button; now every one of these headers
 * ends with this, under the same name as the button in the site's header (SITE_COPY.join). It is
 * an outline, so that it does not compete with what the page itself offers.
 *
 * The utm parameters are added with the rest of the page's links (tagAnchors).
 */
const COMMUNITY = "https://www.superlinear.academy/";

export function joinEntry(lang: "zh" | "en" = "zh", attributes = ""): string {
  const extra = attributes && ` ${attributes}`;
  return lang === "en"
    ? `<a class="join" href="${COMMUNITY}"${extra}>Join free</a>`
    : // A phone's header has room for the first four characters; the name is still read out.
      `<a class="join" href="${COMMUNITY}" aria-label="免费加入超线性学院"${extra}>免费加入<span class="join-name">超线性学院</span></a>`;
}

/** For a dark header; after the page's own `.bar nav` rules. */
export const JOIN_STYLE = `.bar a{white-space:nowrap}.bar nav{align-items:center}.bar nav a.join{display:inline-flex;align-items:center;min-height:38px;padding:0 15px;border-radius:8px;box-shadow:inset 0 0 0 1px rgb(248 241 228/.46);color:#f8f1e4;font-weight:600;white-space:nowrap;transition:background .2s,color .2s}.bar nav a.join:hover,.bar nav a.join:focus-visible{background:#f8f1e4;color:#0f3d23;text-decoration:none}@media (max-width:640px){.join-name{display:none}.bar nav a.join{min-height:44px}}@media (max-width:400px){.bar,.bar nav{gap:10px}.bar nav a.join{padding:0 12px}}@media (max-width:359px){.bar nav a:not(.join){display:none}}`;

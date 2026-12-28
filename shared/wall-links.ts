/**
 * Which of a post's links are places a project lives. Circle turns every 「claude.md」 or
 * 「build.py」 in a post into a web address, and a link followed by Chinese punctuation keeps
 * it; addresses on the author's own machine open for nobody else.
 */
const CODE_NAME =
  /\.(md|mdx|py|sh|js|ts|tsx|jsx|mjs|json|ya?ml|toml|html?|css|txt|csv|zip|swift|rs|rb|java|exe|sql|call|search|storage|bar|logger\.info)$/;
/** Sites a post names in passing (「像claude.ai那样」): not where a project lives. */
const MENTION =
  /^(www\.)?(claude\.ai|x\.com|zhihu\.com|itch\.io|deeplearning\.ai|asp\.net|crates\.io|draw\.io|chess\.com|delta\.com|aa\.com|war\.gov|fal\.ai|z\.ai|bolt\.new|continue\.dev|transistor\.fm|afdian\.com|example\.domain\.com)$/;
const PRIVATE =
  /^(localhost|0\.0\.0\.0|127\.|10\.|192\.168\.|169\.254\.|172\.(1[6-9]|2\d|3[01])\.)/;
/** Chinese punctuation ends an address, with whatever follows it; so does a loose bracket. */
const TAIL =
  /(?:\)?(?:%E3%80%8[0-2D]|%E3%80%91|%E2%80%9D|%EF%BC%8[1-9C]|%EF%BC%9[AB]|[、。」】”，：；！）]).*|\))$/i;

/** The address as it should be shown, or null when it leads nowhere. */
export function projectLink(value: string): string | null {
  let url: URL;
  try {
    url = new URL(value.trim().replace(TAIL, ""));
  } catch {
    return null;
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") return null;
  if (url.username || url.password) return null;
  const host = url.hostname.toLowerCase();
  if (PRIVATE.test(host) || !host.includes(".")) return null;
  // 「com）的」 read as a domain ending; a real Chinese ending has no Latin letters before the code.
  if (/^xn--[a-z]+[^a-z0-9.-]*-/.test(host.split(".").at(-1)!)) return null;
  // Addresses Circle made out of words start with http and have no path.
  if (url.protocol === "http:" && url.pathname === "/" && !url.search) {
    if (CODE_NAME.test(host) || MENTION.test(host)) return null;
    if (/^\d+\.[a-z]+$/.test(host) || host.includes("xn--")) return null;
  }
  url.hash = "";
  return url.toString();
}

/** Links worth showing, in order; one line for the same page over http and https. */
export function projectLinks(values: string[], most = Infinity): string[] {
  const found = new Map<string, string>();
  for (const value of values) {
    const link = projectLink(value);
    if (!link || link.length > 300) continue;
    const key = link.replace(/^https?:\/\//, "").replace(/\/$/, "");
    const known = found.get(key);
    if (known) {
      if (link.startsWith("https:")) found.set(key, link);
    } else if (found.size < most) found.set(key, link);
  }
  return [...found.values()];
}

/**
 * Small edits to built pages that this site does not render itself (ask.lizheng.ai's synced
 * page, city.lizheng.ai's canvas page), used by scripts/prerender-discovery.ts. Nothing here
 * stops a build: where a page no longer has the shape an edit expects, the edit is skipped and
 * the page ships as it was.
 */

const decode = (text: string) =>
  text
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&");

const escapeHtml = (text: string) =>
  text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

const first = (html: string, pattern: RegExp) => {
  const match = html.match(pattern);
  return match ? decode(match[1].replace(/\s+/g, " ").trim()) : "";
};

/** The title, description, address and share picture a built page states in its head. */
export function headOf(html: string) {
  return {
    title: first(html, /<title>([^<]*)<\/title>/),
    description: first(html, /<meta\s+name="description"\s+content="([^"]*)"/),
    canonical: first(html, /<link\s+rel="canonical"\s+href="([^"]*)"/),
    image: first(html, /<meta\s+property="og:image"\s+content="([^"]*)"/) || undefined,
  };
}

/** Puts one JSON-LD block at the end of the head. A page that already has one is left alone. */
export function addStructuredData(html: string, data: unknown): string {
  if (html.includes("application/ld+json") || !html.includes("</head>")) return html;
  const json = JSON.stringify(data).replace(/</g, "\\u003c");
  return html.replace("</head>", `<script type="application/ld+json">${json}</script>\n  </head>`);
}

/**
 * ask.lizheng.ai without scripts: a heading above the sentence the page already carries, and
 * after it how much there is to answer from and who writes the answers.
 */
export function askNoscript(html: string, options: { heading: string; corpus: string }): string {
  const heading = `<h1>${escapeHtml(options.heading)}</h1>`;
  const corpus = `<p>回答依据的材料：${escapeHtml(options.corpus)}。回答由AI写成；要引用立正的话，请引用回答里标出的原文。</p>`;
  if (/<noscript>\s*<h1/.test(html)) return html;
  if (/<noscript>([\s\S]*?)<\/noscript>/.test(html)) {
    return html.replace(
      /<noscript>([\s\S]*?)<\/noscript>/,
      (_, body: string) => `<noscript>${heading}${body}${corpus}</noscript>`
    );
  }
  return html.replace("</body>", `<noscript>${heading}${corpus}</noscript>\n  </body>`);
}

/** Adds addresses the sitemap does not list yet, before its closing tag. */
export function addToSitemap(xml: string, urls: { loc: string; lastmod?: string }[]): string {
  const entries = urls
    .filter(url => !xml.includes(`<loc>${escapeHtml(url.loc)}</loc>`))
    .map(
      url =>
        `  <url>\n    <loc>${escapeHtml(url.loc)}</loc>\n${url.lastmod ? `    <lastmod>${url.lastmod}</lastmod>\n` : ""}  </url>\n`
    )
    .join("");
  return entries && xml.includes("</urlset>") ? xml.replace("</urlset>", `${entries}</urlset>`) : xml;
}

import { companions } from "../../content/reading-companions.ts";
import { esc, reviewed } from "../../shared/library/reading.ts";
export function modified(route: string, original: string) {
  return companions[route] && reviewed > original ? reviewed : original;
}
export function addCompanion(html: string, route: string) {
  const item = companions[route];
  if (!item) return html;
  const [text, href, label] = item;
  const en = /^[A-Z]/.test(text);
  const body = `<aside data-evidence="study" class="study-note"><h2>${en ? "Try it yourself" : "读完试一试"}</h2><p>${esc(text)}</p><a href="${esc(href)}">${esc(label)} →</a></aside>`;
  return html
    .replace(
      "</head>",
      `<style>
.study-note{display:block;position:static;width:90%;max-width:44rem;box-sizing:border-box;margin:32px auto 55px;border-top:1px solid currentColor;padding:22px 0;text-align:left;font:400 17px/1.85 system-ui,sans-serif}
.study-note h2{font:600 18px/1.55 system-ui,sans-serif;letter-spacing:.02em;margin:0}
.study-note p{font:inherit;margin:12px 0}
.study-note a{font-size:16px;text-decoration:underline;text-underline-offset:5px;overflow-wrap:anywhere}
</style></head>`
    )
    .replace("</main>", body + "</main>");
}

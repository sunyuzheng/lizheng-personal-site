import { decisions } from "./decisions.generated.js";
import { prompts } from "./prompts.generated.js";
import { subjects } from "./labels.generated.js";

export const reviewed = "2026-12-21";
export const esc = (s: string) =>
  s
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
const rules = Object.entries(decisions).map(
  ([k, [pattern]]) => [k, new RegExp(pattern, "i")] as const
);
export function decisionFor(text: string) {
  return rules.find(([, rule]) => rule.test(text))?.[0];
}
export function decisionHtml(key?: string, current?: string) {
  if (!key || !Object.hasOwn(decisions, key)) return "";
  const [, question, note, href, title] = decisions[key];
  if (href === current) return "";
  return `<aside class="field-note" data-evidence="decision"><h2>${esc(question)}</h2><p>${esc(note)}</p><a href="${esc(href)}" data-to="evidence">${esc(title)} →</a></aside>`;
}
export function questionLabel(path: string, key: string) {
  return [
    path.slice(5, 15).replaceAll("-", "."),
    prompts[path] ?? subjects[key] ?? "公开问答",
  ].join(" · ");
}
export const noteCss = `
.field-note{margin:32px 0;padding:20px 24px;border:1px solid currentColor;border-color:color-mix(in srgb,currentColor 18%,transparent);border-radius:3px;line-height:1.8}
.field-note h2 a{font-size:inherit}.field-note h2{margin:0 0 8px;font-size:20px;line-height:1.5}
.field-note p{font-size:16px;margin:8px 0}
.field-note a,.from-source a,.research-pair a{display:inline-block;text-decoration:underline;text-underline-offset:4px;text-decoration-thickness:1px;overflow-wrap:anywhere;font-size:15px;text-wrap:pretty}
@media(max-width:560px){.field-note{padding:16px}.field-note h2{font-size:18px}}
`;

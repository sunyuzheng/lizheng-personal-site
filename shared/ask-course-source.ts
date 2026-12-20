// Browser-safe. The archive, public projections and server-rendered pages share this
// contract. A paid lesson never inherits the open transcript's copy or provenance fields.
const ROOT = "https://www.superlinear.academy/c/ai/sections/";
const FIXED = {
  source_type: "course-lesson", source_visibility: "members-only",
  text_access: "excerpt-only", membership_platform: "circle",
} as const;
const NOTES = {
  author: "AI Builders 课程团队", reason: "查看本节教材中的完整讲解。", evidence_role: "published-source",
} as const;
const FIELDS = new Set(["id", "title", "url", "date", "excerpt", ...Object.keys(FIXED), ...Object.keys(NOTES)]);
const plain = (value: unknown, limit: number): value is string =>
  typeof value === "string" && !!value.trim() && Array.from(value).length <= limit &&
  !/(?:https?:|file:|www\.|\/\/|[\uD800-\uDFFF])/iu.test(value);
function isoDay(value: unknown) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const time = Date.parse(value);
  return Number.isFinite(time) && new Date(time).toISOString().slice(0, 10) === value;
}

/** A missing excerpt is normal on a shared page. New stored answers require all fields. */
export function validCourseSource(value: object, mode: "archive" | "display" = "display"): boolean {
  const source = value as Record<string, unknown>;
  const coursePath = typeof source.url === "string" && source.url.startsWith(ROOT);
  if (source.text_access !== "excerpt-only" && !(source.source_type === "course-lesson" && coursePath)) return true;
  const optional = mode === "display";
  return Object.keys(source).every(key => FIELDS.has(key)) &&
    Object.entries(FIXED).every(([key, text]) => source[key] === text) &&
    Object.entries(NOTES).every(([key, text]) => (optional && !(key in source)) || source[key] === text) &&
    typeof source.id === "string" && /^S\d{1,2}$/.test(source.id) &&
    plain(source.title, 240) && source.title.startsWith("AI Builders ·") && !!source.title.slice("AI Builders ·".length).trim() &&
    typeof source.url === "string" && coursePath && /^[1-9]\d*\/lessons\/[1-9]\d*$/.test(source.url.slice(ROOT.length)) &&
    ((optional && !("date" in source)) || isoDay(source.date)) &&
    ((optional && !("excerpt" in source)) || plain(source.excerpt, 180));
}

export function checkCourseSources(sources: object[]) {
  if (sources.some(source => source && !validCourseSource(source))) throw new Error("invalid_source");
}

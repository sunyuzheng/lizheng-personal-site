// Activity describes people. Tags on an individual project belong to the gallery.
export const memberLenses = [
  { id: "everyone", zh: "全部成员", en: "All" },
  { id: "posts", zh: "发过帖子", en: "Posted" },
  { id: "comments", zh: "发过评论", en: "Commented" },
  { id: "makers", zh: "发过项目", en: "Shared projects" },
] as const;
export type MemberLens = (typeof memberLenses)[number]["id"];
export const memberHash = (id: MemberLens) =>
  id === "everyone" ? "" : "#people/" + id;

export function lensFromHash(hash: string): MemberLens {
  return memberLenses.find(l => memberHash(l.id) === hash)?.id ?? "everyone";
}

// Per-member counters measure authorship. A connection can just be a like,
// or a comment received, and is never a proxy for a comment written.
export function activeMembers(
  data: { posts: Uint32Array; comments: Uint32Array },
  kind: "posts" | "comments"
): number[] {
  const result: number[] = [];
  data[kind].forEach((count, i) => {
    if (count > 0) result.push(i);
  });
  return result;
}

export function activitySummary(
  lang: "zh" | "en",
  lens: Exclude<MemberLens, "everyone">,
  members: number,
  projects = 0
) {
  const n = members.toLocaleString("en-US");
  const p = projects.toLocaleString("en-US");
  const en = lang === "en";
  if (lens === "makers")
    return en
      ? n + " makers · " + p + " gallery projects"
      : n + " 位作者 · " + p + " 个配图项目";
  return en
    ? n +
        (members === 1 ? " member" : " members") +
        (lens === "posts" ? " posted" : " commented")
    : n + " 位成员" + (lens === "posts" ? "发过帖子" : "发过评论");
}

export function activityHint(lang: "zh" | "en", lens: MemberLens) {
  if (lens === "makers")
    return lang === "zh"
      ? "点金色的窗，看作品。"
      : "Pick a gold window to see their work.";
  return lang === "zh"
    ? "点金色的窗，认识他们。"
    : "Pick a gold window to meet someone.";
}

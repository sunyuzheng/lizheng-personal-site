// Match the actual video in a citation, never a substring, a playlist or a redirect target.
export function askVideoId(url: URL): string | undefined {
  if (url.protocol !== "https:" || url.username || url.password || url.port) return;
  if (url.hostname === "youtu.be") return /^\/([\w-]{11})\/?$/.exec(url.pathname)?.[1];
  if (!["youtube.com", "www.youtube.com", "m.youtube.com"].includes(url.hostname)) return;
  if (url.pathname === "/watch") {
    const ids = url.searchParams.getAll("v");
    if (ids.length === 1 && /^[\w-]{11}$/.test(ids[0])) return ids[0];
    return;
  }
  return /^\/(?:shorts|embed|live)\/([\w-]{11})\/?$/.exec(url.pathname)?.[1];
}

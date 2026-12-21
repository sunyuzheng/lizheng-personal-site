/** Server-only. Keep the guest index out of the homepage and shared-answer bundles. */
import { interviewEditions, interviewsByVideo } from "./ask-reading.generated.js";
import { askVideoId } from "./ask-reading-url.js";
import { visibleProject, isWallPagesFile, PROJECTS_SPACE_URL, WALL_BLOB_ORIGIN, WALL_PAGES_PATH } from "./project-wall.js";
import { projectPath, WALL_SLUG } from "./wall-pages.js";
import { scopeOf } from "./wall-reading.js";
import type { ReadingLink } from "./reading.js";

type ProjectIndex = Map<string, ReadingLink>;
const projects = new URL(PROJECTS_SPACE_URL);
const wall = `${WALL_BLOB_ORIGIN}/${WALL_PAGES_PATH}`;

async function loadProjects(): Promise<ProjectIndex> {
  // The exact same daily file as /wall/p/ (including projects without pictures).
  // No answer, source URL or slug is ever sent to the blob store.
  const response = await fetch(wall, { redirect: "error", signal: AbortSignal.timeout(1500) });
  if (!response.ok) throw new Error("Wall unavailable");
  const file: unknown = await response.json();
  if (!isWallPagesFile(file) || !file.pages.length) throw new Error("Invalid wall file");
  const index: ProjectIndex = new Map();
  for (const page of file.pages) {
    if (page && visibleProject(page) && typeof page?.s === "string" && WALL_SLUG.test(page.s) && typeof page.n === "string" && page.n.trim())
      index.set(page.s, { href: projectPath(page), title: scopeOf(page)?.title ?? page.n });
  }
  return index;
}

// Share in-flight reads too. After expiry never suggest a project from a stale file.
// Failure omits the optional links for one minute without holding up other answers.
let cached: { until: number; index: Promise<ProjectIndex> } | undefined;
function publicProjects() {
  if (cached && cached.until > Date.now()) return cached.index;
  const entry = {
    until: Date.now() + 300_000,
    index: loadProjects().catch(() => {
      entry.until = Date.now() + 60_000;
      return new Map<string, ReadingLink>();
    }),
  };
  cached = entry;
  return entry.index;
}

/** Only match citations already displayed on the public page. Keep source order and link
 * each guest profile and project at most once across the whole conversation. */
export async function sourceReading(sources: readonly { url: string }[]) {
  const guests = new Map<string, ReadingLink>();
  const slugs = new Set<string>();
  for (const source of sources) {
    let url: URL;
    try { url = new URL(source.url); } catch { continue; }
    const video = askVideoId(url);
    const id = video && (interviewEditions.get(video) ?? video);
    const episode = id && interviewsByVideo.get(id);
    if (episode && guests.size < 2) {
      const [slug, title] = episode;
      if (!guests.has(slug)) guests.set(slug, { href: `/guests/${slug}#video-${id}`, title });
    }
    if (url.origin !== projects.origin || url.username || url.password || !url.pathname.startsWith(projects.pathname)) continue;
    const slug = url.pathname.slice(projects.pathname.length).replace(/\/$/, "");
    if (WALL_SLUG.test(slug)) slugs.add(slug);
  }
  const listed: ReadingLink[] = [];
  if (slugs.size) {
    const index = await publicProjects();
    for (const slug of slugs) {
      const link = index.get(slug);
      if (link) listed.push(link);
      if (listed.length === 2) break;
    }
  }
  return { interviews: [...guests.values()], projects: listed };
}

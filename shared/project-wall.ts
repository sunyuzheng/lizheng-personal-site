/**
 * The project wall's data file (docs/project-wall.md): one entry per project post in
 * Superlinear Academy's Share Your Projects space that has a usable picture, newest first.
 * Written every day by scripts/build-project-wall.ts and read by the page at runtime.
 */

/** Where the daily build publishes, on the same Vercel Blob store as the community map. */
export const WALL_BLOB_ORIGIN =
  "https://kwicxc1px65aokwa.public.blob.vercel-storage.com";
export const WALL_BLOB_DIR = "community/wall";
export const WALL_JSON_PATH = `${WALL_BLOB_DIR}/wall.json`;

export const PROJECTS_SPACE_URL =
  "https://www.superlinear.academy/c/share-your-projects/";

export interface WallItem {
  /** Circle post id. */
  id: number;
  /** Title, as the member wrote it. */
  n: string;
  /** The member's display name; empty when it looked like contact details. */
  a: string;
  /** Verified, public City profile slug. Absent when a post has no confirmed owner. */
  u?: string;
  /** Day posted, YYYY-MM-DD. */
  d: string;
  /** Comments under the post. */
  c: number;
  /** Topic names (已有付费, 开源项目, …). */
  t: string[];
  /** Slug of the post; the address is PROJECTS_SPACE_URL + slug. */
  s: string;
  /** Picture file stem: s/<p>.webp (640 wide) and l/<p>.webp (1400 wide) under WALL_BLOB_DIR. */
  p: string;
  /** Width over height of the picture as shown. */
  ar: number;
  /** The picture's average colour, shown until it loads. */
  col: string;
  /** How well the picture shows the project (see scripts/wall/pictures.ts). */
  sc: number;
  /** Room on the wall: 2 for the best-looking pictures of a month, 1 for the next, 0 otherwise. */
  f: 0 | 1 | 2;
  /** 1 when the picture suits the opening (wide, bright, sharp). */
  h: 0 | 1;
  /** Source width: 0 under 900 px, 1 from 900, 2 from 1200. */
  q: 0 | 1 | 2;
  /** Fingerprint of the post's pictures, so an edited post is looked at again. */
  sig: string;
  /** 1 when one of the post's pictures could not be fetched: the post is looked at again next run. */
  r?: 1;
}

export interface WallFile {
  v: 1;
  generatedAt: string;
  /** Day of the newest post, YYYY-MM-DD. */
  asOf: string;
  /** All published project posts, with or without a picture. */
  total: number;
  /** Published project posts per year. */
  years: Record<string, number>;
  /** Indices into items: the pictures that drift behind the opening words. */
  hero: number[];
  items: WallItem[];
  /** Posts looked at and left out (no usable picture): post id → fingerprint. */
  skipped: Record<string, string>;
}

export function isWallFile(value: unknown): value is WallFile {
  const file = value as WallFile | null;
  return Boolean(
    file &&
      file.v === 1 &&
      Array.isArray(file.items) &&
      Array.isArray(file.hero) &&
      typeof file.total === "number"
  );
}

/**
 * The file behind the project pages and topic pages (api/wall-pages.ts): every published project
 * post, with or without a picture, newest first.
 */
export const WALL_PAGES_PATH = `${WALL_BLOB_DIR}/pages.json`;

export interface WallPage {
  /** Verified public City slug when available. */
  u?: string;
  id: number;
  /** Slug of the post: the page is /wall/p/<s>, the post PROJECTS_SPACE_URL + s. */
  s: string;
  n: string;
  a: string;
  d: string;
  c: number;
  t: string[];
  /** Picture file stem, as in WallItem; empty when the post has no picture to show. */
  p: string;
  ar: number;
  col: string;
  /** How the post opens, in the member's words. */
  x: string;
  /** Where the post links outside the community. */
  k: string[];
  /** Keys of the topic pages it is on (shared/wall-hubs.ts). */
  h: string[];
}

export interface WallPagesFile {
  v: 1;
  generatedAt: string;
  asOf: string;
  pages: WallPage[];
  /** GitHub stars and last push of the projects that open a topic page (shared/wall-picks.ts). */
  repos?: { read: string; stars: Record<string, { n: number; d: string }> };
}

export function isWallPagesFile(value: unknown): value is WallPagesFile {
  const file = value as WallPagesFile | null;
  return Boolean(file && file.v === 1 && Array.isArray(file.pages));
}

export const wallPictureUrl = (item: WallItem, size: "s" | "l", base: string) =>
  `${base}/${size}/${item.p}.webp`;

/** "上千" once there are a thousand; before that the hundreds, rounded down ("900多"). */
export function projectsInWords(total: number) {
  if (total >= 10000) return `${Math.floor(total / 10000)}万多`;
  if (total >= 2000) return `${Math.floor(total / 1000)}千多`;
  if (total >= 950) return "上千";
  return `${Math.floor(total / 100) * 100}多`;
}

// Public origin check on 2026-12-21. Guard a stale daily snapshot by ID and slug.
// A changed slug has to be checked independently.
type BySlug = Pick<WallItem,"id"|"s">;
export const visibleProject=(p:BySlug)=>!(p.id===39540402 && p.s==="gemini-antigravity-0-1");
export const originalProject=(p:BySlug)=>p.id===39423737 && p.s==="ipsion-bc27b6"
  ? "https://www.superlinear.academy/c/posts/ipsion-bc27b6" : PROJECTS_SPACE_URL+p.s;
export function visiblePictures(file:WallFile):WallFile {
  if(file.items.every(visibleProject))return file;
  const items=file.items.filter(visibleProject);
  const hero=file.hero.map(i=>items.indexOf(file.items[i])).filter(i=>i>=0);
  const years={...file.years};
  for(const item of file.items)if(!visibleProject(item))years[item.d.slice(0,4)]--;
  return {...file,items,hero,years,total:file.total-(file.items.length-items.length)};
}

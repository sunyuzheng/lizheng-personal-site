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

export const wallPictureUrl = (item: WallItem, size: "s" | "l", base: string) =>
  `${base}/${size}/${item.p}.webp`;

/** "上千" once there are a thousand; before that the hundreds, rounded down ("900多"). */
export function projectsInWords(total: number) {
  if (total >= 10000) return `${Math.floor(total / 10000)}万多`;
  if (total >= 2000) return `${Math.floor(total / 1000)}千多`;
  if (total >= 950) return "上千";
  return `${Math.floor(total / 100) * 100}多`;
}

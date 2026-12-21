/**
 * The wall's data file and where it lives. Published every day by the
 * community workflow (docs/project-wall.md); the dev server reads the local
 * files written by `pnpm community:wall`.
 */
import {
  isWallFile,
  originalProject, visiblePictures,
  WALL_BLOB_DIR,
  WALL_BLOB_ORIGIN,
  type WallFile,
  type WallItem,
} from "@shared/project-wall";

const DEV = Boolean(import.meta.env?.DEV);
const BASE = DEV ? "/community/wall" : `${WALL_BLOB_ORIGIN}/${WALL_BLOB_DIR}`;

export const pictureUrl = (item: WallItem, size: "s" | "l") =>
  `${BASE}/${size}/${item.p}.webp`;

export const postUrl = (item: WallItem) => originalProject(item);

/** The project's own page on this site (shared/wall-pages.ts). */
export const pageUrl = (item: WallItem) => `/wall/p/${item.s}`;

export async function loadWall(): Promise<WallFile | null> {
  try {
    const response = await fetch(`${BASE}/wall.json`);
    if (!response.ok) return null;
    const json: unknown = await response.json();
    return isWallFile(json) ? visiblePictures(json) : null;
  } catch {
    return null;
  }
}

export function formatDay(day: string) {
  const [year, month, date] = day.split("-").map(Number);
  return `${year}年${month}月${date}日`;
}

export const escapeHtml = (value: string) =>
  value.replace(
    /[&<>"]/g,
    char => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[char]!
  );

// The two homepage views share one snapshot. A failed request can be retried.
let snapshot: Promise<WallFile | null> | undefined;
export function homeWall() {
  return (snapshot ??= loadWall().then(file => {
    if (!file) snapshot = undefined;
    return file;
  }));
}

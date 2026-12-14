import type { Community } from "./data";

const candidates = new WeakMap<Community, number[]>();

/** Rank public, named, non-team members by distinct contacts. The pool
 * size is relative to the entire city, even when many windows have no edges. */
export function activeMembers(c: Community): number[] {
  const cached = candidates.get(c);
  if (cached) return cached;
  const people: number[] = [];
  for (let i = 0; i < c.count; i++) {
    if (c.degree[i] && c.linked[i] && c.names[i]?.trim() && !c.staff.has(i))
      people.push(i);
  }
  people.sort(
    (a, b) => c.degree[b] - c.degree[a] || (c.linked[a] < c.linked[b] ? -1 : 1)
  );
  const pool = people.slice(0, Math.max(2, Math.ceil(c.count / 100)));
  candidates.set(c, pool);
  return pool;
}

function memoryKey(surface: string) {
  return "city.introductions.v1." + surface;
}
function recent(surface: string): string[] {
  try {
    const values: unknown = JSON.parse(
      localStorage.getItem(memoryKey(surface)) ?? "[]"
    );
    if (Array.isArray(values))
      return values.filter(v => typeof v === "string").slice(0, 12);
  } catch {
    /* Storage is optional, including in private browsing. */
  }
  return [];
}

// Only short public link checksums, on this device. Never log searches,
// chosen profiles, member names or the full candidate pool.
export function rememberIntro(surface: string, id: string) {
  if (!id) return;
  try {
    localStorage.setItem(
      memoryKey(surface),
      JSON.stringify(
        [id, ...recent(surface).filter(x => x !== id)].slice(0, 12)
      )
    );
  } catch {
    /* A fresh shuffle will still work on the next visit. */
  }
}

/** Draw without replacement, putting recent automatic introductions at
 * the back, least recently seen first. Does not mutate the caller's list. */
export function drawOrder<T>(
  items: readonly T[],
  key: (item: T) => string,
  surface: string,
  random: () => number = Math.random,
  prefer?: (item: T) => boolean
): T[] {
  const history = recent(surface);
  const fresh: T[] = [],
    previous: T[] = [];
  for (const item of items)
    (history.includes(key(item)) ? previous : fresh).push(item);
  for (let end = fresh.length - 1; end > 0; end--) {
    const j = Math.floor(random() * (end + 1));
    [fresh[j], fresh[end]] = [fresh[end], fresh[j]];
  }
  previous.sort((a, b) => history.indexOf(key(b)) - history.indexOf(key(a)));
  // Composition can reorder unseen candidates only. If an entire region
  // was just shown, move on to another region before repeating people.
  if (prefer) fresh.sort((a, b) => Number(prefer(b)) - Number(prefer(a)));
  return fresh.concat(previous);
}

export function visitOrder<T>(
  items: readonly T[],
  key: (item: T) => string,
  surface: string,
  random: () => number = Math.random
): T[] {
  const order = drawOrder(items, key, surface, random);
  if (order.length) rememberIntro(surface, key(order[0]));
  return order;
}

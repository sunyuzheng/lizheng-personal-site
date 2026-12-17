import type { Community } from "./data";

// A bookmark for a public connection. Neither array indices (reordered in
// new snapshots) nor display names (which can change) make good links.
// This is a routing checksum, not authentication or a privacy boundary.
function fingerprint(id: string) {
  let n = 2166136261;
  for (let i = 0; i < id.length; i++)
    n = Math.imul(n ^ id.charCodeAt(i), 16777619);
  return n >>> 0;
}

// The same member continues from the static harbour or the live window.
// Resolve only unambiguous, public members. A stale link returns to the city.
export function personHash(id: string) {
  return id ? "#person/" + fingerprint(id).toString(36) : "";
}
export function resolvePerson(c: Community, hash: string) {
  hash = hash.replace(/\?paused=1$/, "");
  if (!/^#person\/[a-z0-9]{1,7}$/.test(hash)) return -1;
  const key = parseInt(hash.slice(8), 36);
  let match = -1;
  for (let i = 0; i < c.linked.length; i++) {
    if (!c.linked[i] || fingerprint(c.linked[i]) !== key) continue;
    if (match !== -1) return -1;
    match = i;
  }
  return match >= 0 && c.names[match] && !c.staff.has(match) ? match : -1;
}

export function pairHash(a: string, b: string) {
  if (!a || !b || a === b) return "";
  const x = fingerprint(a);
  const y = fingerprint(b);
  return (
    "#pair/" + Math.min(x, y).toString(36) + "-" + Math.max(x, y).toString(36)
  );
}

// Resolve only against today's public, named, non-staff connections. If the
// pair has disappeared, or a checksum is ambiguous, use the regular tour.
export function resolvePair(c: Community, hash: string) {
  const match = /^#pair\/([a-z0-9]{1,7})-([a-z0-9]{1,7})$/.exec(hash);
  if (!match) return null;
  const lo = parseInt(match[1], 36),
    hi = parseInt(match[2], 36);
  if (lo >= hi) return null;
  let a = -1,
    b = -1;
  for (let i = 0; i < c.linked.length; i++) {
    if (!c.linked[i]) continue;
    const n = fingerprint(c.linked[i]);
    if (n === lo) {
      if (a !== -1) return null;
      a = i;
    }
    if (n === hi) {
      if (b !== -1) return null;
      b = i;
    }
  }
  if (
    a < 0 ||
    b < 0 ||
    c.staff.has(a) ||
    c.staff.has(b) ||
    !c.names[a] ||
    !c.names[b] ||
    c.names[a] === c.names[b]
  )
    return null;
  for (let k = c.offsets[a]; k < c.offsets[a + 1]; k++) {
    const pair = c.adjacency[k];
    if (
      (c.pairA[pair] === b || c.pairB[pair] === b) &&
      c.pairComments[pair] > 0 &&
      c.pairFirst[pair] >= Math.max(c.joined[a], c.joined[b])
    )
      return { a, b, pair };
  }
  return null;
}

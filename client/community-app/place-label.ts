// Try both sides of the window as well as above and below. A long name or
// a low window may rule out the usual spot. Compare actual paths, not just
// bounding boxes, so a high arch leaves usable room underneath it.
export function placeLabel(
  x: number,
  y: number,
  width: number,
  ceiling: number,
  shore: number,
  w: number,
  h: number,
  curves: number[][],
  /** How far the label keeps from the picture's left and right edges. */
  edge = 9
) {
  const clamp = (n: number, min: number, max: number) =>
    Math.min(max, Math.max(min, n));
  const gap = 21;
  const maxTop = shore - h - 8;
  const positions = [
    [x - 28, y + gap],
    [x - w + 28, y + gap],
    [x - w / 2, y + gap],
    [x + gap, y - h / 2],
    [x - gap - w, y - h / 2],
    [x - 28, y - h - gap],
    [x - w + 28, y - h - gap],
    [x - w / 2, y - h - gap],
  ];
  let best = { left: 0, top: 0, score: Infinity };
  for (const [u, v] of positions) {
    const left = clamp(u, edge, width - w - edge),
      top = clamp(v, ceiling, maxTop);
    const inside = (a: number, b: number, d: number) =>
      a > left - d && a < left + w + d && b > top - d && b < top + h + d;
    if (inside(x, y, 16)) continue;
    let score = Math.abs(top - v) + Math.abs(left - u) * 0.04;
    for (const [sx, sy, , p, , q, tx, ty] of curves) {
      if (inside(tx, ty, 8)) score += 300;
      for (let n = 1; n < 24; n++) {
        const t = n / 24,
          a = 1 - t;
        if (
          inside(
            sx + (tx - sx) * t,
            sy * a ** 3 + 3 * p * a * a * t + 3 * q * a * t * t + ty * t ** 3,
            5
          )
        )
          score += 12;
      }
    }
    if (score < best.score) best = { left, top, score };
    if (!score) break;
  }
  if (!Number.isFinite(best.score)) {
    return { left: clamp(x - w / 2, edge, width - w - edge), top: y - h - gap };
  }
  return best;
}

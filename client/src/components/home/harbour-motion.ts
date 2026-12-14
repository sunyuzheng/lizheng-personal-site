import { VISIT_MS as periodMs } from "../../../community-app/member-tour";
import { visitOrder } from "../../../community-app/discovery";
import { FOCUS, GOLD, beam } from "../../../community-app/relationships";
import type plans from "./harbour-paths.json";

type Plan = typeof plans.wide;
type Context = CanvasRenderingContext2D;

const arrival = 1.1;
const fadeMs = periodMs - 360;
const branchMs = 800;

function ramp(t: number, start: number, end: number) {
  const x = Math.min(1, Math.max(0, (t - start) / (end - start)));
  return x * x * (3 - 2 * x);
}

// Control points for an exact sub-curve. The trace, its comet tail and the
// static SVG all land on the same two windows, including on very tall phones.
function axis(p: number[], i: number, t: number) {
  const s = 1 - t;
  const a = s * s * p[i] + 2 * s * t * p[i + 2] + t * t * p[i + 4];
  const b = s * s * p[i + 2] + 2 * s * t * p[i + 4] + t * t * p[i + 6];
  return [s * a + t * b, b - a];
}

function trace(
  ctx: Context,
  scale: number,
  p: number[],
  from: number,
  to: number,
  colour: string,
  width: number,
  alpha: number
) {
  const [x, dx] = axis(p, 0, from),
    [y, dy] = axis(p, 1, from);
  const [u, du] = axis(p, 0, to),
    [v, dv] = axis(p, 1, to);
  const k = to - from;
  ctx.globalAlpha = alpha;
  ctx.strokeStyle = colour;
  ctx.lineWidth = width;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.bezierCurveTo(x + k * dx, y + k * dy, u - k * du, v - k * dv, u, v);
  // The geometry follows the responsive artwork. Keep strokes in CSS pixels,
  // matching vector-effect="non-scaling-stroke" in the still.
  ctx.save();
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
  ctx.stroke();
  ctx.restore();
}

// Prerender each falloff once. No full-frame blur, WebGL context or graph
// download on the landing page.
function glowSprite(rgb: string) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 128;
  const ctx = canvas.getContext("2d")!;
  const gradient = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  for (const [at, alpha] of [
    [0, 1],
    [0.09, 0.84],
    [0.26, 0.38],
    [0.55, 0.1],
    [1, 0],
  ])
    gradient.addColorStop(at, "rgba(" + rgb + "," + alpha + ")");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 128, 128);
  return canvas;
}

function painter(ctx: Context, plan: Plan) {
  const { width, height, shore, scenes, lamps, crowns } = plan;
  const unit = width < 1000 ? 1.38 : 1;
  const sprites = new Map<string, HTMLCanvasElement>();
  function light(rgb: string) {
    if (!sprites.has(rgb)) sprites.set(rgb, glowSprite(rgb));
    return { colour: `rgb(${rgb})`, sprite: sprites.get(rgb)! };
  }
  function streak(s: number) {
    const { rgb, width, alpha } = beam(s);
    return { ...light(rgb), width, alpha };
  }
  const white = light(FOCUS),
    gold = light(GOLD);
  const shots = scenes.map(({ arc, strength, branches }) => ({
    arc,
    lead: streak(strength),
    branches: branches.map(([s, ...path], i) => ({
      edge: streak(s),
      path,
      // Even a full fan finishes at least 400 ms before the fade.
      start: 0.32 + i * Math.min(0.14, 1.12 / Math.max(1, branches.length - 1)),
    })),
  }));
  function glow(
    x: number,
    y: number,
    r: number,
    a: number,
    tint: typeof white
  ) {
    glint(x, y, r, r, a, tint);
  }
  function glint(
    x: number,
    y: number,
    w: number,
    h: number,
    a: number,
    tint: typeof white
  ) {
    ctx.globalAlpha = a;
    ctx.drawImage(tint.sprite, x - w, y - h, 2 * w, 2 * h);
  }
  function dot(x: number, y: number, r: number, colour: string, a: number) {
    ctx.globalAlpha = a;
    ctx.fillStyle = colour;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  // The white ring is the sole selection marker. The window at its
  // centre keeps its own light, regardless of the outgoing line colours.
  function focus(x: number, y: number, a: number, age: number) {
    const pulse = 1 - ramp(age, 0, 1.05);
    glow(x, y, unit * 42, a * (0.4 + 0.35 * pulse), white);
    if (pulse > 0) glint(x, y, unit * 89, unit * 3, a * pulse, white);
    ctx.globalAlpha = a;
    ctx.strokeStyle = white.colour;
    ctx.lineWidth = unit * 2.2;
    ctx.beginPath();
    ctx.arc(x, y, unit * (12 + 3 * pulse), 0, Math.PI * 2);
    ctx.stroke();
  }

  // Broken reflections grow wider towards the viewer.
  function reflection(x: number, a: number, time: number, tint: typeof white) {
    glint(x, shore + 2, 108, 11, 0.72 * a, tint);
    ctx.fillStyle = tint.colour;
    for (let i = 0; i < 94; i++) {
      const z = (i / 94) ** 1.5;
      const phase = i * 57.39 + x;
      const shimmer = 0.5 + 0.5 * Math.sin(phase * 4 + time * 3.3);
      const spread =
        (11 + 83 * z) * Math.sin(phase + time * 0.58) * Math.cos(phase * 13);
      const w = (3 + z * 24) * (0.45 + shimmer);
      ctx.globalAlpha = a * (1 - z) * (0.11 + 0.67 * shimmer ** 3);
      ctx.fillRect(
        x + spread - w / 2,
        shore + 1 + (height - shore - 3) * z + Math.sin(phase - time * 2),
        w,
        1 + z * 1.4
      );
    }
  }

  return (elapsed: number, index: number, scale: number) => {
    const shot = shots[index];
    const time = elapsed / 1000,
      phase = elapsed % periodMs,
      t = phase / 1000,
      { arc, lead } = shot;
    const alpha = 1 - ramp(phase, fadeMs, periodMs);
    const out = ramp(t, 0.08, arrival);
    const x = axis(arc, 0, out)[0],
      y = axis(arc, 1, out)[0];

    ctx.setTransform(
      ctx.canvas.width / width,
      0,
      0,
      ctx.canvas.height / height,
      0,
      0
    );
    ctx.clearRect(0, 0, width, height);
    ctx.lineCap = "round";
    // A wave of light through existing lit windows, never a second set of
    // member positions. The skyline itself does not move.
    ctx.fillStyle = gold.colour;
    for (let i = 0; i < lamps.length; i += 2) {
      const lx = lamps[i],
        ly = lamps[i + 1];
      const wave = Math.max(0, 1 - Math.abs(lx - x) / 190) * alpha;
      const a =
        (0.24 + wave * 0.76) *
        (0.5 + 0.5 * Math.sin(time * 2.5 + i * 31.3 + ly * 0.02));
      if (a < 0.12) continue;
      if (a > 0.45) glow(lx, ly, 11 * unit, a * 0.85, gold);
      ctx.globalAlpha = a;
      ctx.fillRect(lx - 1.25, ly - 1.6, 2.5, 3.2);
    }
    ctx.fillStyle = white.colour;
    for (const [cx, cy] of crowns) {
      const shine = (0.5 + 0.5 * Math.cos(cx * 0.046 - time * 2.1)) ** 4;
      glow(cx, cy, 36 * unit, shine * 0.74, white);
      ctx.globalAlpha = shine * 0.88;
      ctx.fillRect(cx - 0.65, cy - 14, 1.3, 28);
      ctx.fillRect(cx - 10, cy - 0.65, 20, 1.3);
    }
    const intensity = alpha * lead.alpha;
    if (out > 0 && out < 1) {
      const sweep = Math.sin(out * Math.PI) * intensity;
      glint(x, shore + 8, 168, 34, 0.29 * sweep, lead);
      reflection(x, 0.62 * sweep, time, lead);
    }
    reflection(arc[0], alpha, time, white);
    reflection(arc[6], intensity * out * 0.64, time, lead);
    for (const { path, edge, start: delay } of shot.branches) {
      const progress = ramp(t, delay, delay + branchMs / 1000);
      if (!progress) continue;
      const light = alpha * edge.alpha;
      trace(ctx, scale, path, 0, progress, edge.colour, edge.width, light);
      const bx = axis(path, 0, progress)[0],
        by = axis(path, 1, progress)[0];
      glow(bx, by, unit * 17, light, edge);
      dot(bx, by, unit * (progress < 1 ? 2.75 : 2), edge.colour, light);
    }
    // The moving head attracts attention. Once it lands the whole line has
    // exactly the same weight as any branch with that interaction count.
    if (out < 1)
      trace(
        ctx,
        scale,
        arc,
        out,
        1,
        lead.colour,
        lead.width,
        0.45 * intensity * ramp(t, 0, 0.3)
      );
    if (out > 0)
      trace(ctx, scale, arc, 0, out, lead.colour, lead.width, intensity);
    if (out > 0 && out < 1) {
      const energy = Math.sin(out * Math.PI) ** 0.5 * intensity;
      for (let j = 1; j <= 9; j++) {
        const tail = Math.max(0, out - j * 0.024);
        trace(
          ctx,
          scale,
          arc,
          tail,
          out,
          lead.colour,
          lead.width * (2.65 - 0.165 * j),
          energy * 0.22
        );
      }
      glow(x, y, unit * 148, 0.31 * energy, lead);
      glow(x, y, unit * 69, 0.94 * energy, lead);
      glow(x, y, unit * 23, intensity, lead);
      dot(x, y, unit * 5.9, white.colour, intensity);
    } else if (out === 1) {
      const hit = 1 - ramp(t, arrival, arrival + 0.85);
      glow(x, y, unit * (17 + hit * 40), intensity, lead);
      dot(x, y, unit * (2 + hit * 2), lead.colour, intensity);
    }
    focus(arc[0], arc[1], alpha, t);
    ctx.globalAlpha = 1;
  };
}

// The city link covers half the screen. An idle cursor over the skyline
// should only hold the current member when it rests on the map label.
export function holdHarbourLink(
  city: Pick<Element, "matches">,
  label: Pick<Element, "matches">,
  fineHover: boolean
) {
  return (
    city.matches(":focus-visible, :active") ||
    (fineHover && label.matches(":hover"))
  );
}

export function mountHarbour(
  canvas: HTMLCanvasElement,
  data: typeof plans,
  onScene: (index: number) => void
) {
  const ctx = canvas.getContext("2d");
  const city = canvas.closest<HTMLAnchorElement>(".hero-city")!;
  const label = city.querySelector(".map-label")!;
  const image = city.querySelector("img")!;
  const fineHover = window.matchMedia("(hover: hover) and (pointer: fine)");
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
  const narrow = window.matchMedia("(max-width: 860px)");
  const viewport = () => (narrow.matches ? data.narrow : data.wide);
  // The two prints have the same members in the same order. Pick once per
  // visit, before choosing a renderer, even without Canvas or animation.
  const order = visitOrder(
    data.wide.scenes.map((_, i) => i),
    i => data.wide.scenes[i].link,
    "harbour"
  );
  let current = order[0];
  onScene(current);
  if (!ctx || !window.IntersectionObserver || !window.ResizeObserver)
    return { setPaused() {}, destroy() {} };

  let paused = false,
    inView = false,
    frame = 0;
  let elapsed = 0,
    lastDraw = 0,
    scale = 1;
  let draw: ReturnType<typeof painter> | undefined;
  let plan: Plan | undefined;

  // Touch browsers may apply :active only after the finger lifts.
  let touching = false;
  const touchEvents = ["touchstart", "touchend", "touchcancel"] as const;
  function onTouch(event: TouchEvent) {
    touching = event.targetTouches.length > 0;
  }

  function paint() {
    const index = order[Math.floor(elapsed / periodMs) % order.length];
    draw!(elapsed, index, scale);
    if (index !== current) {
      current = index;
      onScene(index);
    }
  }

  function tickHarbour(now: number) {
    const phase = elapsed % periodMs;
    const sweeping = phase < arrival * 1000;
    if (!lastDraw || now - lastDraw >= 1000 / (sweeping ? 60 : 30) - 1) {
      const delta = lastDraw ? Math.min(100, now - lastDraw) : 0;
      // Complete the current fan and hold its link for pointer, touch and
      // keyboard users. Only advance the clock when painting a frame.
      const holding =
        phase + delta >= fadeMs &&
        (touching || holdHarbourLink(city, label, fineHover.matches));
      elapsed += holding ? fadeMs - phase : delta;
      paint();
      lastDraw = now;
    }
    frame = requestAnimationFrame(tickHarbour);
  }
  function sync() {
    cancelAnimationFrame(frame);
    lastDraw = 0;
    const next = viewport();
    if (reduced.matches || !image.complete || !image.naturalWidth) {
      city.classList.remove("motion-ready");
      return;
    }
    if (!inView || document.hidden) return;
    if (plan !== next) {
      plan = next;
      draw = painter(ctx!, plan);
    }
    const rect = canvas.getBoundingClientRect();
    scale = Math.min(
      window.devicePixelRatio,
      2,
      2080 / rect.width,
      1500 / rect.height
    );
    const width = Math.round(rect.width * scale),
      height = Math.round(rect.height * scale);
    if (width !== canvas.width || height !== canvas.height) {
      canvas.width = width;
      canvas.height = height;
    }
    // Resizing clears the buffer. Repaint in the same layout pass.
    paint();
    city.classList.add("motion-ready");
    if (!paused) frame = requestAnimationFrame(tickHarbour);
  }
  const visibility = new IntersectionObserver(([entry]) => {
    inView = entry.isIntersecting;
    sync();
  });
  const resize = new ResizeObserver(sync);
  visibility.observe(canvas);
  resize.observe(canvas);
  for (const type of touchEvents)
    city.addEventListener(type, onTouch, { passive: true });
  document.addEventListener("visibilitychange", sync);
  image.addEventListener("load", sync);
  reduced.addEventListener("change", sync);
  narrow.addEventListener("change", sync);
  return {
    setPaused(value: boolean) {
      paused = value;
      sync();
    },
    destroy() {
      cancelAnimationFrame(frame);
      visibility.disconnect();
      resize.disconnect();
      for (const type of touchEvents) city.removeEventListener(type, onTouch);
      document.removeEventListener("visibilitychange", sync);
      image.removeEventListener("load", sync);
      reduced.removeEventListener("change", sync);
      narrow.removeEventListener("change", sync);
      city.classList.remove("motion-ready");
    },
  };
}

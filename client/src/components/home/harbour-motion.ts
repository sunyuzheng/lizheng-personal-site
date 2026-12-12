import { FOCUS, TINT } from "../../../community-app/relationships";
import type plans from "./harbour-paths.json";

type Plan = typeof plans.wide;
type Context = CanvasRenderingContext2D;
const period = 5.2;
const arrival = 1.46;
const returnStart = 2.99;
const returnEnd = 4.38;
const white = "#fffce0";
const gold = "rgb(" + FOCUS + ")";
const tints = TINT.map(rgb => "rgb(" + rgb + ")");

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
  ctx.stroke();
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
  const sprites = [glowSprite("255,185,65"), ...TINT.slice(1).map(glowSprite)];
  const shots = scenes.map(({ arc, branches }) => ({
    arc,
    branches: branches.map(([tie, ...path], i) => ({
      tie,
      path,
      start:
        (path[0] === arc[0] && path[1] === arc[1] ? 0.52 : 1.32) + i * 0.102,
    })),
  }));
  function glow(x: number, y: number, r: number, a: number, tie = 0) {
    ctx.globalAlpha = a;
    ctx.drawImage(sprites[tie], x - r, y - r, r * 2, r * 2);
  }
  function glint(x: number, y: number, w: number, h: number, a: number) {
    ctx.globalAlpha = a;
    ctx.drawImage(sprites[0], x - w, y - h, 2 * w, 2 * h);
  }
  function dot(x: number, y: number, r: number, colour: string, a: number) {
    ctx.globalAlpha = a;
    ctx.fillStyle = colour;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  function ring(x: number, y: number, r: number, a: number) {
    ctx.globalAlpha = a;
    ctx.strokeStyle = white;
    ctx.lineWidth = unit * 1.4;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.stroke();
  }
  function light(x: number, y: number, a: number, age: number) {
    const pulse = ramp(age, 0, 1.05);
    glow(x, y, unit * 46, a);
    if (age >= 0 && age < 1.05) {
      glow(x, y, unit * 93, a * (1 - pulse) * 0.82);
      glint(x, y, unit * 98, unit * 3, a * (1 - pulse));
      ring(x, y, unit * (10 + 34 * pulse), a * (1 - pulse) * 0.74);
    }
    ring(x, y, unit * 11, 0.86 * a);
    dot(x, y, unit * 5.4, white, a);
  }
  // Shimmer directly below the two featured windows. The apparent width
  // of the broken reflections grows towards the viewer.
  function reflection(x: number, a: number, time: number) {
    glint(x, shore + 2, 108, 11, 0.72 * a);
    ctx.fillStyle = gold;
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

  return (time: number) => {
    const index = Math.floor(time / period);
    const shot = shots[index % shots.length];
    const t = time - index * period,
      { arc } = shot;
    const alpha = 1 - ramp(t, 4.58, period);
    const out = ramp(t, 0.08, arrival);
    const back = ramp(t, returnStart, returnEnd);
    const head = out - back;
    const x = axis(arc, 0, head)[0],
      y = axis(arc, 1, head)[0];
    const start = alpha * (0.64 + 0.36 * (1 - out + back));
    const end = alpha * (0.42 + 0.58 * out - 0.25 * back);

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
    // Lead into the next scene with its source window. The gold line only
    // ever represents one pair; the current curve fades before the next one.
    if (t > period - 0.46) {
      const next = shots[(index + 1) % shots.length].arc;
      const lead = ramp(t, period - 0.46, period);
      light(next[0], next[1], lead, 0);
      reflection(next[0], lead, time);
    }
    // A wave of light through existing lit windows, never a second set of
    // member positions. The skyline itself does not move.
    ctx.fillStyle = white;
    for (let i = 0; i < lamps.length; i += 2) {
      const lx = lamps[i],
        ly = lamps[i + 1];
      const wave = Math.max(0, 1 - Math.abs(lx - x) / 190) * alpha;
      const a =
        (0.24 + wave * 0.76) *
        (0.5 + 0.5 * Math.sin(time * 2.5 + i * 31.3 + ly * 0.02));
      if (a < 0.12) continue;
      if (a > 0.45) glow(lx, ly, 11 * unit, a * 0.85);
      ctx.globalAlpha = a;
      ctx.fillRect(lx - 1.25, ly - 1.6, 2.5, 3.2);
    }
    for (const [cx, cy] of crowns) {
      const shine = (0.5 + 0.5 * Math.cos(cx * 0.046 - time * 2.1)) ** 4;
      glow(cx, cy, 36 * unit, shine * 0.74);
      ctx.globalAlpha = shine * 0.88;
      ctx.fillRect(cx - 0.65, cy - 14, 1.3, 28);
      ctx.fillRect(cx - 10, cy - 0.65, 20, 1.3);
    }
    if (head > 0 && head < 1) {
      const strength = Math.sin(head * Math.PI);
      glint(x, shore + 8, 168, 34, 0.29 * strength);
      reflection(x, 0.62 * strength, time);
    }
    reflection(arc[0], start, time);
    reflection(arc[6], end, time);
    for (const { path, tie, start: delay } of shot.branches) {
      const progress = ramp(t, delay, delay + 1.05);
      if (!progress) continue;
      const strength = alpha * [0, 0.57, 0.53, 0.77][tie];
      trace(
        ctx,
        path,
        0,
        progress,
        tints[tie],
        unit * (0.84 + tie * 0.16),
        strength
      );
      const bx = axis(path, 0, progress)[0],
        by = axis(path, 1, progress)[0];
      glow(bx, by, unit * 17, strength, tie);
      dot(bx, by, unit * (progress < 1 ? 2.75 : 2), tints[tie], alpha * 0.94);
    }

    if (out < 1)
      trace(ctx, arc, out, 1, gold, 1.6 * unit, 0.51 * alpha * ramp(t, 0, 0.3));
    if (out > 0) {
      trace(ctx, arc, 0, out, "#ffac38", 14 * unit, 0.095 * alpha);
      trace(ctx, arc, 0, out, gold, 6.5 * unit, 0.22 * alpha);
      trace(ctx, arc, 0, out, gold, 2.55 * unit, 0.97 * alpha);
    }
    light(arc[0], arc[1], start, t < returnStart ? t : t - returnEnd);
    light(arc[6], arc[7], end * ramp(t, 0, 0.3), t - arrival);
    if (head > 0 && head < 1) {
      const dir = back > 0 ? 1 : -1;
      const energy = Math.sin(head * Math.PI) ** 0.5;
      for (let j = 1; j <= 9; j++) {
        const tail = Math.max(0, Math.min(1, head + dir * j * 0.024));
        trace(
          ctx,
          arc,
          tail,
          head,
          white,
          unit * (6 - 0.34 * j),
          energy * 0.22
        );
      }
      glow(x, y, unit * 148, 0.31 * energy);
      glow(x, y, unit * 69, 0.94 * energy);
      glow(x, y, unit * 23, 1);
      dot(x, y, unit * 5.9, white, 1);
    }
    ctx.globalAlpha = 1;
  };
}

export function mountHarbour(
  canvas: HTMLCanvasElement,
  data: typeof plans,
  onScene: (link: string) => void
) {
  const ctx = canvas.getContext("2d");
  const city = canvas.closest(".hero-city")!;
  const image = city.querySelector("img")!;
  if (!ctx || !window.IntersectionObserver || !window.ResizeObserver)
    return null;

  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
  const narrow = window.matchMedia("(max-width: 860px)");
  let paused = false,
    inView = false,
    frame = 0;
  let elapsed = 0,
    previous = 0,
    lastDraw = 0;
  let draw: ReturnType<typeof painter> | undefined;
  let plan: Plan | undefined;

  // Link the scene actually painted, including a paused frame. The SVG
  // fallback always shows the first pair for its viewport.
  let currentLink = "";
  function report(plan: Plan, seconds: number) {
    const { scenes } = plan;
    const link = scenes[Math.floor(seconds / period) % scenes.length].link;
    if (link === currentLink) return;
    currentLink = link;
    onScene(link);
  }

  function tickHarbour(now: number) {
    if (previous) elapsed += Math.min(100, now - previous);
    previous = now;
    const phase = (elapsed / 1000) % period;
    const sweeping =
      phase < arrival || (phase >= returnStart && phase < returnEnd);
    if (!lastDraw || now - lastDraw >= 1000 / (sweeping ? 60 : 30) - 1) {
      draw!(elapsed / 1000);
      report(plan!, elapsed / 1000);
      if (!lastDraw) city.classList.add("motion-ready");
      lastDraw = now;
    }
    frame = requestAnimationFrame(tickHarbour);
  }
  function sync() {
    cancelAnimationFrame(frame);
    previous = lastDraw = 0;
    const next = narrow.matches ? data.narrow : data.wide;
    if (reduced.matches) {
      report(next, 0);
      city.classList.remove("motion-ready");
      return;
    }
    if (!inView || document.hidden || !image.complete || !image.naturalWidth)
      return;
    if (plan !== next) {
      plan = next;
      draw = painter(ctx!, plan);
    }
    const rect = canvas.getBoundingClientRect();
    const scale = Math.min(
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
    if (paused) {
      draw!(elapsed / 1000);
      report(plan!, elapsed / 1000);
      city.classList.add("motion-ready");
    } else frame = requestAnimationFrame(tickHarbour);
  }
  const visibility = new IntersectionObserver(([entry]) => {
    inView = entry.isIntersecting;
    sync();
  });
  const resize = new ResizeObserver(sync);
  visibility.observe(canvas);
  resize.observe(canvas);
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
      document.removeEventListener("visibilitychange", sync);
      image.removeEventListener("load", sync);
      reduced.removeEventListener("change", sync);
      narrow.removeEventListener("change", sync);
      city.classList.remove("motion-ready");
    },
  };
}

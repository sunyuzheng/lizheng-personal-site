/**
 * The view over the map of who knows whom (embed.ts): where it is centred, how
 * close, how far it has been turned, and how steeply it is seen (the disc is
 * flat, seen at an angle like a city from a plane). It keeps turning for a
 * moment after a flick, and flies smoothly from one place to another.
 */
import type { View } from "./renderer";

interface Pose {
  cx: number;
  cy: number;
  zoom: number;
  angle: number;
}

interface Flight {
  from: Pose;
  to: Pose;
  start: number;
  duration: number;
  /** How far to pull back mid-flight, in log zoom. */
  lift: number;
}

const ease = (t: number) =>
  t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

export class Camera implements Pose {
  cx = 0;
  cy = 0;
  zoom = 300;
  angle = 0;
  width = 1;
  height = 1;
  dpr = 1;
  minZoom = 50;
  maxZoom = 20000;
  /** Screen offset of the point the camera centres on (e.g. beside a panel). */
  offsetX = 0;
  offsetY = 0;
  /**
   * Vertical squash after turning: 1 looks straight down; less looks at the
   * city from an angle, so its disc becomes a turning ellipse.
   */
  squash = 1;
  /**
   * The city's radius (world units). The view may move only as far as keeps
   * the city filling the screen: barely at the overview, freely once zoomed
   * in. Past that the city resists like elastic and springs back when let go.
   */
  cityRadius = Infinity;
  /** Extra room, e.g. while framing a person near the edge beside a panel. */
  slack = 0;
  private flight: Flight | null = null;
  private spin = 0;
  private flingRate = 0;

  /** How far from the middle the view's centre may be at a zoom. */
  private bounds(zoom = this.zoom) {
    const visible = Math.min(this.width, this.height) / 2 / zoom;
    return Math.max(0.1, this.cityRadius - visible * 0.85) + this.slack;
  }

  /**
   * Where the view would be after zooming by a factor while keeping the
   * world point under (sx, sy) in place, kept inside the bounds.
   */
  zoomTarget(sx: number, sy: number, factor: number): Pose {
    const zoom = this.clampZoom(this.zoom * factor);
    const [wx, wy] = this.toWorld(sx, sy);
    const dx = (sx - this.width / 2 - this.offsetX) / zoom;
    const dy = (sy - this.height / 2 - this.offsetY) / zoom / this.squash;
    const cos = Math.cos(this.angle);
    const sin = Math.sin(this.angle);
    let cx = wx - (dx * cos + dy * sin);
    let cy = wy - (-dx * sin + dy * cos);
    const d = Math.hypot(cx, cy);
    const bounds = this.bounds(zoom);
    if (d > bounds) {
      cx *= bounds / d;
      cy *= bounds / d;
    }
    return { cx, cy, zoom, angle: this.angle };
  }

  toScreen(x: number, y: number): [number, number] {
    const dx = (x - this.cx) * this.zoom;
    const dy = (y - this.cy) * this.zoom;
    const cos = Math.cos(this.angle);
    const sin = Math.sin(this.angle);
    return [
      this.width / 2 + this.offsetX + dx * cos - dy * sin,
      this.height / 2 + this.offsetY + (dx * sin + dy * cos) * this.squash,
    ];
  }

  toWorld(sx: number, sy: number): [number, number] {
    const dx = (sx - this.width / 2 - this.offsetX) / this.zoom;
    const dy = (sy - this.height / 2 - this.offsetY) / this.zoom / this.squash;
    const cos = Math.cos(this.angle);
    const sin = Math.sin(this.angle);
    return [this.cx + dx * cos + dy * sin, this.cy - dx * sin + dy * cos];
  }

  view(): View {
    const s = this.zoom * this.dpr;
    const cos = Math.cos(this.angle);
    const sin = Math.sin(this.angle);
    const a = s * cos;
    const b = s * sin * this.squash;
    const c = -s * sin;
    const d = s * cos * this.squash;
    const ox = (this.width / 2 + this.offsetX) * this.dpr;
    const oy = (this.height / 2 + this.offsetY) * this.dpr;
    return {
      matrix: [
        a,
        b,
        c,
        d,
        ox - (a * this.cx + c * this.cy),
        oy - (b * this.cx + d * this.cy),
      ],
      scale: s,
      dpr: this.dpr,
      width: Math.round(this.width * this.dpr),
      height: Math.round(this.height * this.dpr),
    };
  }

  private clampZoom(zoom: number) {
    return Math.min(this.maxZoom, Math.max(this.minZoom, zoom));
  }

  /** Zooms by a factor while keeping the world point under (sx, sy) in place. */
  zoomAt(sx: number, sy: number, factor: number) {
    this.flight = null;
    const [wx, wy] = this.toWorld(sx, sy);
    this.zoom = this.clampZoom(this.zoom * factor);
    const [nx, ny] = this.toWorld(sx, sy);
    this.cx += wx - nx;
    this.cy += wy - ny;
  }

  /** Turns the city around the world point under (sx, sy). */
  rotateAt(sx: number, sy: number, radians: number) {
    this.flight = null;
    const [wx, wy] = this.toWorld(sx, sy);
    this.angle += radians;
    const [nx, ny] = this.toWorld(sx, sy);
    this.cx += wx - nx;
    this.cy += wy - ny;
  }

  panBy(dx: number, dy: number) {
    this.flight = null;
    const cos = Math.cos(this.angle);
    const sin = Math.sin(this.angle);
    const sy = dy / this.squash;
    let wx = -(dx * cos + sy * sin) / this.zoom;
    let wy = -(-dx * sin + sy * cos) / this.zoom;
    const before = Math.hypot(this.cx, this.cy);
    const after = Math.hypot(this.cx + wx, this.cy + wy);
    const bounds = this.bounds();
    if (after > bounds && after > before) {
      // Stiffer the further past the edge (measured on screen).
      const k = 1 / (1 + ((after - bounds) * this.zoom) / 15);
      wx *= k;
      wy *= k;
    }
    this.cx += wx;
    this.cy += wy;
  }

  /** Brings the view back inside the bounds, if a gesture left it outside. */
  springBack() {
    const d = Math.hypot(this.cx, this.cy);
    const bounds = this.bounds();
    if (d <= bounds || this.flight) return;
    const k = bounds / d;
    this.flyTo({ cx: this.cx * k, cy: this.cy * k }, 380);
  }

  /** A slow turn while nobody is touching the map (radians per second). */
  setSpin(radiansPerSecond: number) {
    this.spin = radiansPerSecond;
  }

  /**
   * Keeps turning after a flick, slowing to a stop (radians per second); 0
   * stops it, as a finger on a spinning record does.
   */
  fling(radiansPerSecond: number) {
    if (radiansPerSecond) this.flight = null;
    this.flingRate = radiansPerSecond;
  }

  /** Whether a flick is still turning the view. */
  get flinging() {
    return this.flingRate !== 0;
  }

  flyTo(to: Partial<Pose>, duration = 1100) {
    this.flingRate = 0;
    const target: Pose = {
      cx: to.cx ?? this.cx,
      cy: to.cy ?? this.cy,
      zoom: this.clampZoom(to.zoom ?? this.zoom),
      angle: to.angle ?? this.angle,
    };
    // Take the short way round.
    while (target.angle - this.angle > Math.PI) target.angle -= Math.PI * 2;
    while (target.angle - this.angle < -Math.PI) target.angle += Math.PI * 2;
    const distance = Math.hypot(target.cx - this.cx, target.cy - this.cy);
    const span =
      Math.min(this.width, this.height) / Math.min(this.zoom, target.zoom);
    const lift =
      distance > span * 0.6 ? Math.log(1 + distance / span) * 0.6 : 0;
    this.flight = {
      from: { cx: this.cx, cy: this.cy, zoom: this.zoom, angle: this.angle },
      to: target,
      start: performance.now(),
      duration,
      lift,
    };
  }

  get flying() {
    return this.flight !== null;
  }

  /** Advances any flight, flick or slow turn. */
  update(now: number, dt: number) {
    if (this.flight) {
      const { from, to, start, duration, lift } = this.flight;
      const t = Math.min(1, (now - start) / duration);
      const e = ease(t);
      this.cx = from.cx + (to.cx - from.cx) * e;
      this.cy = from.cy + (to.cy - from.cy) * e;
      const logZoom =
        Math.log(from.zoom) + (Math.log(to.zoom) - Math.log(from.zoom)) * e;
      this.zoom = Math.exp(logZoom - lift * Math.sin(Math.PI * e));
      this.angle = from.angle + (to.angle - from.angle) * e;
      if (t >= 1) this.flight = null;
    } else if (this.flingRate) {
      this.angle += this.flingRate * dt;
      this.flingRate *= Math.exp(-dt * 2.4);
      if (Math.abs(this.flingRate) < 0.03) this.flingRate = 0;
    } else {
      this.angle += this.spin * dt;
    }
  }
}

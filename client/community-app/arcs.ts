/**
 * The lines between people, over the skyline of city.lizheng.ai (docs/community-graph.md).
 *
 * Two members who have liked or answered each other are joined by one arc of light through the
 * sky, from the roof above one's window to the roof above the other's: low between neighbours,
 * high between people who joined years apart. There are tens of thousands of them and each is
 * faint, so what shows is where the city talks most. Lights run along some of them.
 *
 * When one member is looked at, their own lines are drawn again, brighter, from their window to
 * each of the others', and the rest of the sky steps back.
 *
 * Drawn with WebGL2 on a canvas of its own over the skyline (skyline.ts, a 2D canvas). The
 * arcs of the whole city pass behind the buildings: a row of roof heights (one for each pixel of
 * the skyline's width) tells the shader where a building stands. Where WebGL2 is missing the
 * skyline simply has no lines in its sky.
 */
import {
  strengthOf,
  interactions,
  shaderColour,
  beam,
  sampledFirst,
  levelOf,
  LINE_LIMIT,
} from "./relationships";
import type { Community } from "./data";
import type { SkylineLayout, SkylineView } from "./embed";

const VERTEX = `#version 300 es
precision highp float;
// Along the arc (0–1) and across it (-1 or 1).
layout(location = 0) in vec2 aAt;
layout(location = 1) in vec4 aEnds;
// The month the two first met, how much they have said to each other (0–1), a number of their own.
layout(location = 2) in vec3 aPair;
// Visibility flag for the all-city pass. The second pass draws stronger lines last.
layout(location = 3) in float aVisible;

uniform vec2 uSize;
uniform vec3 uView;      // zoom, pan, panY
uniform float uMonth;
uniform float uWidth;
uniform float uSpan;     // the skyline's width
uniform float uSkyTop;
uniform float uNear;     // closer than this, an arc leans to one side so that it shows
uniform float uGrow;     // the looked-at member's lines draw themselves: 0–1
uniform float uFocus;    // 1 for the looked-at member's lines
uniform float uGround;   // the waterline
uniform float uMirror;   // 1 while drawing the lines' light on the water

out float vAcross;
out float vAlong;
out vec2 vPlace;
out float vWeight;
out float vSeed;

void main() {
  float grown = uFocus > 0.5
    ? clamp(uGrow * 1.5 - aPair.z * 0.5, 0.0, 1.0)
    : uMonth < 0.0 ? 1.0 : clamp(uMonth - aPair.x, 0.0, 1.0);
  bool hidden = grown <= 0.0 || (uFocus < 0.5 && aVisible < 0.5);
  float t = aAt.x * grown;
  vec2 a = aEnds.xy;
  vec2 b = aEnds.zw;
  float reach = abs(b.x - a.x);
  float top = min(a.y, b.y);
  float room = max(top - uSkyTop, 24.0);
  // How high it rises: by how far apart the two are, a little differently for each pair.
  float rise = room * pow(clamp(reach / uSpan, 0.0, 1.0), 0.66) * (0.8 + 0.2 * aPair.z)
    + uNear * (0.35 + 0.5 * aPair.z);
  vec2 c = vec2(
    (a.x + b.x) * 0.5 + (reach < uNear ? uNear * (aPair.z - 0.5) * 1.6 : 0.0),
    top - 2.0 * rise
  );
  float u = 1.0 - t;
  vec2 p = u * u * a + 2.0 * u * t * c + t * t * b;
  vec2 d = 2.0 * u * (c - a) + 2.0 * t * (b - c);
  vec2 n = normalize(vec2(-d.y, d.x) + vec2(0.0, 1e-5));
  // On the water the sky lies upside down, and shallower.
  vec2 q = uMirror > 0.5 ? vec2(p.x, uGround + (uGround - p.y) * 0.24) : p;
  float intensity = uMonth >= 0.0 ? 0.0 : aPair.y;
  float width = mix(${beam(0).width.toFixed(3)}, ${beam(1).width.toFixed(3)}, intensity);
  vec2 s = q * uView.x + uView.yz + n * aAt.y * uWidth * 0.5 *
    (uFocus>0.5 ? width : 0.75+0.31*intensity);
  gl_Position = hidden
    ? vec4(2.0, 2.0, 0.0, 1.0)
    : vec4(s.x / uSize.x * 2.0 - 1.0, 1.0 - s.y / uSize.y * 2.0, 0.0, 1.0);
  vAcross = aAt.y;
  vAlong = aAt.x;
  vPlace = p;
  vWeight = intensity;
  vSeed = aPair.z;
}`;

const FRAGMENT = `#version 300 es
precision highp float;
in float vAcross;
in float vAlong;
in vec2 vPlace;
in float vWeight;
in float vSeed;

uniform sampler2D uRoofs;
uniform float uSpan;
uniform float uTime;
uniform float uFocus;
uniform float uDim;      // how far the whole city's lines step back
uniform float uLevel;    // how far the looked-at member's lines have faded in
uniform float uGain;
uniform float uGround;
uniform float uMirror;

out vec4 colour;

void main() {
  float edge = 1.0 - smoothstep(0.35, 1.0, abs(vAcross));
  vec3 tint = mix(${shaderColour(0)},${shaderColour(1)},vWeight);
  if (uFocus > 0.5) {
    float alpha = edge * uLevel * mix(${beam(0).alpha.toFixed(3)}, 1.0, vWeight) * uGain;
    colour = vec4(tint * alpha, alpha);
    return;
  }
  // Behind the buildings (on the water, every line shows as far as the shore).
  float roof = texture(uRoofs, vec2((vPlace.x + 0.5) / uSpan, 0.5)).r;
  if (uMirror < 0.5 && vPlace.y > roof - 0.5) discard;
  float strength = 0.0048 + 0.145 * pow(vWeight, 3.0);
  // A glint occasionally follows an established conversation.
  float glint = 0.0;
  if (uTime > 0.0 && vWeight > 0.45 && vSeed < 0.015) {
    float at = fract(uTime * (0.045 + 0.05 * fract(vSeed * 37.0)) + vSeed * 91.0);
    float gone = (vAlong - at);
    glint = smoothstep(-0.16, 0.0, gone) * (1.0 - smoothstep(0.0, 0.012, gone));
  }
  // Fainter where it leaves a roof and where it lands, so the roofs stay clean.
  float ends = smoothstep(0.0, 0.12, vAlong) * (1.0 - smoothstep(0.88, 1.0, vAlong));
  // (The closest pairs most of all: many of them start from the same few roofs.)
  float low = mix(0.2,0.06,vWeight);
  float alpha = edge * (strength * (low + (1.0 - low) * ends) + glint * 0.5) * uGain * (1.0 - 0.82 * uDim);
  colour = vec4(mix(tint, vec3(1.0), glint * 0.5) * alpha, alpha);
}`;

function compile(gl: WebGL2RenderingContext, type: number, source: string) {
  const shader = gl.createShader(type)!;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS))
    throw new Error(gl.getShaderInfoLog(shader) || "shader");
  return shader;
}

export class Arcs {
  private gl: WebGL2RenderingContext;
  private program: WebGLProgram;
  private uniforms: Record<string, WebGLUniformLocation | null> = {};
  private strip: WebGLBuffer;
  private segments: number;
  /** The whole city's arcs, in the order people first met; and one member's. */
  private all: { vao: WebGLVertexArrayObject; buffer: WebGLBuffer };
  private own: { vao: WebGLVertexArrayObject; buffer: WebGLBuffer };
  private close: { vao: WebGLVertexArrayObject; buffer: WebGLBuffer };
  private closeBy: Uint32Array;
  private order: Uint32Array;
  /** How many of the arcs, in that order, had begun by each month. */
  private begunBy: Uint32Array;
  private ownCount = 0;
  private ownOf = -1;
  private roofs: WebGLTexture;
  private roofValues = new Float32Array(1);
  private roofMonth = -1;
  private layout: SkylineLayout | null = null;
  lost = false;

  constructor(
    private canvas: HTMLCanvasElement,
    private c: Community,
    private options: { coarse: boolean }
  ) {
    const gl = canvas.getContext("webgl2", {
      alpha: true,
      antialias: false,
      premultipliedAlpha: true,
      powerPreference: "high-performance",
    });
    if (!gl) throw new Error("webgl2");
    this.gl = gl;
    this.segments = options.coarse ? 18 : 30;
    const program = gl.createProgram()!;
    gl.attachShader(program, compile(gl, gl.VERTEX_SHADER, VERTEX));
    gl.attachShader(program, compile(gl, gl.FRAGMENT_SHADER, FRAGMENT));
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS))
      throw new Error(gl.getProgramInfoLog(program) || "link");
    this.program = program;
    for (const name of [
      "uSize",
      "uView",
      "uMonth",
      "uWidth",
      "uSpan",
      "uSkyTop",
      "uNear",
      "uGrow",
      "uFocus",
      "uRoofs",
      "uTime",
      "uDim",
      "uLevel",
      "uGain",
      "uGround",
      "uMirror",
    ])
      this.uniforms[name] = gl.getUniformLocation(program, name);

    // One strip of triangles along an arc, shared by all of them.
    const strip = new Float32Array((this.segments + 1) * 4);
    for (let k = 0; k <= this.segments; k++) {
      strip.set([k / this.segments, -1, k / this.segments, 1], k * 4);
    }
    this.strip = gl.createBuffer()!;
    gl.bindBuffer(gl.ARRAY_BUFFER, this.strip);
    gl.bufferData(gl.ARRAY_BUFFER, strip, gl.STATIC_DRAW);
    this.all = this.makeSet();
    this.own = this.makeSet();
    this.close = this.makeSet();

    // In the order people first met, so a month of the past is the first so many of them.
    const { c: community } = this;
    this.order = new Uint32Array(community.pairCount);
    for (let k = 0; k < community.pairCount; k++) this.order[k] = k;
    this.order.sort(
      (p, q) => community.pairFirst[p] - community.pairFirst[q] || p - q
    );
    this.begunBy = new Uint32Array(community.months + 2);
    for (let k = 0; k < community.pairCount; k++)
      this.begunBy[community.pairFirst[k] + 1]++;
    for (let m = 1; m < this.begunBy.length; m++)
      this.begunBy[m] += this.begunBy[m - 1];

    // The same count for the pairs who talk back and forth (the team's own aside).
    this.closeBy = new Uint32Array(community.months + 2);
    for (let k = 0; k < community.pairCount; k++)
      if (
        levelOf(community, k) === 4 &&
        !community.staff.has(community.pairA[k]) &&
        !community.staff.has(community.pairB[k])
      )
        this.closeBy[community.pairFirst[k] + 1]++;
    for (let m = 1; m < this.closeBy.length; m++)
      this.closeBy[m] += this.closeBy[m - 1];

    this.roofs = gl.createTexture()!;
  }

  private makeSet() {
    const gl = this.gl;
    const vao = gl.createVertexArray()!;
    const buffer = gl.createBuffer()!;
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.strip);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    const stride = 8 * 4;
    gl.enableVertexAttribArray(1);
    gl.vertexAttribPointer(1, 4, gl.FLOAT, false, stride, 0);
    gl.vertexAttribDivisor(1, 1);
    gl.enableVertexAttribArray(2);
    gl.vertexAttribPointer(2, 3, gl.FLOAT, false, stride, 16);
    gl.vertexAttribDivisor(2, 1);
    gl.enableVertexAttribArray(3);
    gl.vertexAttribPointer(3, 1, gl.FLOAT, false, stride, 28);
    gl.vertexAttribDivisor(3, 1);
    gl.bindVertexArray(null);
    return { vao, buffer };
  }

  /** The skyline was laid out anew: every arc gets its ends again. */
  setLayout(layout: SkylineLayout) {
    const { gl, c, canvas } = this;
    this.layout = layout;
    canvas.width = Math.round(layout.width / layout.dpr);
    canvas.height = Math.round(layout.height / layout.dpr);
    const data = new Float32Array(c.pairCount * 8);
    const close: number[] = [];
    for (let k = 0; k < c.pairCount; k++) {
      const pair = this.order[k];
      const a = c.pairA[pair];
      const b = c.pairB[pair];
      // The team is in touch with nearly everyone: their lines show only when one of them is
      // looked at, or the sky would be theirs alone.
      const team = c.staff.has(a) || c.staff.has(b);
      const seed = ((pair * 2654435761) >>> 0) / 4294967296;
      const arc = [
        layout.winX[a],
        layout.roofY[a],
        layout.winX[b],
        layout.roofY[b],
        c.pairFirst[pair],
        strengthOf(c, pair),
        seed,
        1,
      ];
      if (!team && levelOf(c, pair) === 4) close.push(...arc);
      // Hidden from the first pass: the team's, and those drawn again on top.
      if (team || levelOf(c, pair) === 4) arc[7] = 0;
      data.set(arc, k * 8);
    }
    gl.bindBuffer(gl.ARRAY_BUFFER, this.all.buffer);
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.close.buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(close), gl.STATIC_DRAW);
    this.roofValues = new Float32Array(Math.max(1, Math.ceil(layout.total)));
    this.roofMonth = -1;
    this.ownOf = -1;
  }

  /** One member's lines, from their window to each of the others', the closest first. */
  private setOwn(member: number) {
    const { gl, c, layout } = this;
    this.ownOf = member;
    this.ownCount = 0;
    if (member < 0 || !layout) return;
    const own = [];
    for (let k = c.offsets[member]; k < c.offsets[member + 1]; k++) {
      const pair = c.adjacency[k];
      own.push({ pair, count: interactions(c, pair), level: levelOf(c, pair) });
    }
    const pairs = sampledFirst(
      own.sort((a, b) => b.count - a.count),
      LINE_LIMIT,
      ({ pair }) =>
        layout.winX[c.pairA[pair] === member ? c.pairB[pair] : c.pairA[pair]] /
        layout.total
    );
    const shown = Math.min(pairs.length, LINE_LIMIT);
    const data = new Float32Array(shown * 8);
    for (let k = 0; k < shown; k++) {
      const { pair } = pairs[k];
      const other = c.pairA[pair] === member ? c.pairB[pair] : c.pairA[pair];
      data.set(
        [
          layout.winX[member],
          layout.winY[member],
          layout.winX[other],
          layout.winY[other],
          0,
          strengthOf(c, pair),
          k / Math.max(1, shown),
          1,
        ],
        k * 8
      );
    }
    gl.bindBuffer(gl.ARRAY_BUFFER, this.own.buffer);
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.DYNAMIC_DRAW);
    this.ownCount = shown;
  }

  /**
   * Draws the sky as the skyline is shown just now. `roofline` fills a row with the roof's height
   * at each pixel of the skyline's width, as far as the city stands in that month.
   */
  draw(
    view: SkylineView,
    now: number,
    still: boolean,
    roofline: (into: Float32Array) => void,
    full = true,
    replay = false
  ) {
    const { gl, layout, c } = this;
    if (!layout || this.lost) return;
    if (view.focus !== this.ownOf) this.setOwn(view.focus);
    if (view.month !== this.roofMonth) {
      this.roofMonth = view.month;
      roofline(this.roofValues);
      gl.bindTexture(gl.TEXTURE_2D, this.roofs);
      gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
      gl.texImage2D(
        gl.TEXTURE_2D,
        0,
        gl.R32F,
        this.roofValues.length,
        1,
        0,
        gl.RED,
        gl.FLOAT,
        this.roofValues
      );
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    }
    gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.enable(gl.BLEND);
    // One line over another: where thousands cross, the sky takes their colour and no more
    // (added up as light, the busiest roofs burned out to white).
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.useProgram(this.program);
    const u = this.uniforms;
    gl.uniform2f(u.uSize, layout.width, layout.height);
    gl.uniform3f(u.uView, view.zoom, view.pan, view.panY);
    gl.uniform1f(u.uMonth, replay ? view.month : -1);
    gl.uniform1f(u.uSpan, layout.total);
    gl.uniform1f(u.uSkyTop, layout.skyTop);
    gl.uniform1f(u.uNear, 26 * layout.dpr);
    gl.uniform1f(u.uTime, still ? 0 : now / 1000);
    // Someone looked at: the city's lines step well back. Someone only pointed at: a little,
    // and not at all if they have no lines of their own to show.
    gl.uniform1f(
      u.uDim,
      view.focus >= 0 && this.ownCount ? view.level * (view.held ? 1 : 0.45) : 0
    );
    gl.uniform1f(u.uLevel, view.level);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.roofs);
    gl.uniform1i(u.uRoofs, 0);
    const vertices = (this.segments + 1) * 2;

    // The whole city's lines, as many as had begun by this month.
    const month = Math.max(0, Math.min(c.months, view.month));
    const begun = this.begunBy[Math.min(c.months + 1, Math.floor(month) + 1)];
    gl.uniform1f(u.uFocus, 0);
    gl.uniform1f(u.uGrow, 1);
    // Thin lines stay thin when the picture is magnified, and a little wider.
    gl.uniform1f(
      u.uWidth,
      layout.dpr *
        (layout.total > layout.width * 1.5 ? 1.2 : 1.45) *
        Math.min(1.9, Math.sqrt(Math.max(1, view.zoom)))
    );
    gl.uniform1f(u.uGround, layout.ground);
    gl.bindVertexArray(this.all.vao);
    // A skyline several screens wide has its lines packed lower and closer: each is fainter.
    // (Standing still, with no lights running along them, they are a little brighter instead.)
    const packed =
      (layout.total > layout.width * 1.5 ? 0.5 : 1) * (still ? 1.3 : 1);
    if (begun > 0 && full) {
      gl.uniform1f(u.uMirror, 0);
      gl.uniform1f(u.uGain, packed);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, vertices, begun);
    }
    // People who talk back and forth, over all the rest: there are few of them, and they are
    // what the eye should find.
    const close = this.closeBy[Math.min(c.months + 1, Math.floor(month) + 1)];
    if (close > 0 && (full || replay)) {
      gl.uniform1f(u.uGain, replay ? 2 : packed);
      gl.bindVertexArray(this.close.vao);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, vertices, close);
    }

    // One member's lines, over the buildings.
    if (view.focus >= 0 && this.ownCount && view.level > 0.01) {
      gl.uniform1f(u.uFocus, 1);
      gl.uniform1f(u.uMirror, 0);
      gl.uniform1f(u.uGain, 1);
      gl.uniform1f(
        u.uGrow,
        still ? 1 : Math.min(1, (now - view.since) / (view.held ? 760 : 320))
      );
      gl.uniform1f(u.uWidth, layout.dpr * 1.28);
      gl.bindVertexArray(this.own.vao);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, vertices, this.ownCount);
    }
    gl.bindVertexArray(null);
  }
}

// Offline snapshot. Render the actual map with its real hit-test coordinates.
// Do not import the graph, member IDs or the map renderer in the homepage hero.
import { mountSkyline } from "../client/community-app/skyline.ts";
import { activeMembers } from "../client/community-app/discovery.ts";
import { decode } from "../client/community-app/data.ts";
import {
  personHash,
  resolvePerson,
} from "../client/community-app/pair-link.ts";
import { strengthOf } from "../client/community-app/relationships.ts";
import {
  flightPath,
  selectCrossing,
} from "../client/community-app/skyline-motion.ts";
export { etching } from "./florence-print.mjs";

function print(data, width, height, foot = 0) {
  const canvas = document.createElement("canvas");
  canvas.style.cssText =
    "position:fixed;inset:0;width:" + width + "px;height:" + height + "px";
  document.body.append(canvas);
  const mobile = width < 700;
  const map = mountSkyline({
    canvas,
    data,
    reducedMotion: true,
    coarse: mobile,
    print: true,
    onPick() {},
    onHover() {},
    page: foot
      ? { foot: () => foot, head: () => (mobile ? 249 : 215) }
      : undefined,
  });
  const { dpr, ground, winX, winY } = map.layout();
  const { zoom, pan, panY } = map.view();
  const point = i => [
    (winX[i] * zoom + pan) / dpr,
    (winY[i] * zoom + panY) / dpr,
  ];
  const src = canvas.toDataURL("image/webp", mobile ? 0.88 : 0.76);
  map.destroy();
  canvas.remove();
  const shore = ground / dpr;
  const plan = {
    width,
    height,
    shore,
    generatedAt: data.generatedAt,
    members: data.count,
    scenes: [],
  };
  function choose(i) {
    const [x, y] = point(i);
    if (x < width * 0.056 || x > width * 0.93 || y < 55 || y > shore - 34)
      return;
    const shot = selectCrossing(
      data,
      i,
      point,
      width,
      40,
      shore - 6,
      mobile ? 3 : 4,
      1
    );
    if (!shot || shot.branches.length < 2) return;
    const arc = ({ member }, j = 0) =>
      flightPath(x, y, ...point(member), (mobile ? 55 : 36) + 13 * j).map(
        n => Math.round(n * 100) / 100
      );
    return {
      link: personHash(data.linked[i]),
      arc: arc(shot.main),
      strength: strengthOf(data, shot.main.pair),
      branches: shot.branches.map((edge, index) => [
        strengthOf(data, edge.pair),
        ...arc(edge, index + 1),
      ]),
    };
  }
  return { src, plan, choose };
}
export function render(file) {
  const c = decode(file);
  const wide = print(c, 1440, 540),
    narrow = print(c, 390, 405);
  const shots = [];
  for (const id of activeMembers(c)) {
    const a = wide.choose(id),
      b = narrow.choose(id);
    if (a && b && resolvePerson(c, a.link) === id) shots.push([a, b]);
  }
  // Spread the opening windows across the visible streets. Never change
  // a real destination for the sake of a more symmetrical composition.
  shots.sort((a, b) => a[1].arc[0] - b[1].arc[0]);
  const count = Math.min(shots.length, 48);
  if (count < 16) throw Error("Only " + count + " shared scenes in print");
  for (let i = 0; i < count; i++) {
    const [a, b] = shots[Math.floor((i * shots.length) / count)];
    wide.plan.scenes.push(a);
    narrow.plan.scenes.push(b);
  }
  return {
    plans: { wide: wide.plan, narrow: narrow.plan },
    images: {
      "public/home/harbour": wide.src,
      "public/home/harbour-mobile": narrow.src,
      "community-app/poster": print(c, 1440, 900, 95).src,
      "community-app/poster-mobile": print(c, 390, 844, 169).src,
    },
  };
}

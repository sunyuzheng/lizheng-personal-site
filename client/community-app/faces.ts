/**
 * Names and faces over the skyline of city.lizheng.ai, while one member is looked at: theirs
 * beside their window, and those of the people they are closest to at the windows their lines
 * land on. A face can be clicked to walk on to that person. As many are shown as fit without
 * covering one another or the page's words; the rest stay lit windows.
 */
import type { Community, Neighbour } from "./data";
import { escapeHtml, type FaceSheet } from "./panel";

interface Chip {
  member: number;
  element: HTMLButtonElement;
  /** Its size, measured once it is in the page. */
  width: number;
  height: number;
  own: boolean;
}

/** How many of someone's people are tried, the closest first. */
const TRIED = 1;

export class FaceChips {
  private chips: Chip[] = [];
  private shown = -1;
  private next = -1;
  private placedFor = "";

  constructor(
    private layer: HTMLElement,
    private c: Community,
    private faces: FaceSheet,
    private noName: string,
    on: { walk(member: number): void }
  ) {
    layer.addEventListener("click", event => {
      const chip = (event.target as HTMLElement).closest<HTMLElement>(
        "[data-member]"
      );
      if (chip) on.walk(Number(chip.dataset.member));
    });
  }

  private face(member: number, size: number) {
    const { c } = this;
    const cell = c.avatarCell[member];
    if (cell < 0 || !c.avatars || !this.faces.url) {
      const name = c.names[member];
      const initial = name ? [...name][0].toUpperCase() : "·";
      return `<span class="face" aria-hidden="true">${escapeHtml(initial)}</span>`;
    }
    const { columns, rows } = c.avatars;
    const style = `background-image:url('${this.faces.url}');background-size:${columns * size}px ${rows * size}px;background-position:-${(cell % columns) * size}px -${Math.floor(cell / columns) * size}px`;
    return `<span class="face photo" aria-hidden="true" style="${style}"></span>`;
  }

  /** The member looked at (-1 for nobody) and the people they know, the closest first. */
  show(member: number, neighbours: Neighbour[]) {
    const next = neighbours[0]?.member ?? -1;
    if (member === this.shown && this.next === next) return;
    this.next = next;
    this.shown = member;
    this.placedFor = "";
    this.layer.textContent = "";
    this.chips = [];
    if (member < 0) return;
    this.faces.load();
    const people = [member, ...neighbours.slice(0, TRIED).map(n => n.member)];
    people.forEach((who, index) => {
      const own = index === 0;
      const element = document.createElement("button");
      element.type = "button";
      element.className = own ? "chip own" : "chip";
      element.dataset.member = String(who);
      element.innerHTML = `${this.face(who, own ? 34 : 24)}<span class="chip-name">${escapeHtml(this.c.names[who] || this.noName)}</span>`;
      if (own) element.tabIndex = -1;
      this.layer.appendChild(element);
      this.chips.push({ member: who, element, width: 0, height: 0, own });
    });
    for (const chip of this.chips) {
      chip.width = chip.element.offsetWidth;
      chip.height = chip.element.offsetHeight;
    }
  }

  /**
   * Puts each face at its window, given where the windows are on the screen just now (`locate`,
   * CSS pixels, or null when out of view) and the parts of the page to keep clear of.
   */
  place(
    locate: (member: number) => [number, number] | null,
    key: string,
    keepClear: DOMRect[],
    width: number,
    height: number
  ) {
    if (!this.chips.length || key === this.placedFor) return;
    this.placedFor = key;
    const taken: { x0: number; y0: number; x1: number; y1: number }[] =
      keepClear.map(rect => ({
        x0: rect.left,
        y0: rect.top,
        x1: rect.right,
        y1: rect.bottom,
      }));
    const free = (x0: number, y0: number, x1: number, y1: number) =>
      x0 >= 6 &&
      y0 >= 6 &&
      x1 <= width - 6 &&
      y1 <= height - 6 &&
      !taken.some(
        box => x0 < box.x1 && x1 > box.x0 && y0 < box.y1 && y1 > box.y0
      );
    for (const chip of this.chips) {
      const at = locate(chip.member);
      let placed = false;
      if (at) {
        const [x, y] = at;
        const face = chip.own ? 34 : 24;
        // The face sits just above the window, where the line lands; its name runs to the right
        // or, failing that, to the left. The member looked at stands a little further off.
        const lift = chip.own ? 16 : 10;
        const top = y - lift - face;
        for (const side of [1, -1]) {
          const x0 = side > 0 ? x - face / 2 : x + face / 2 - chip.width;
          const x1 = x0 + chip.width;
          if (!free(x0 - 3, top - 3, x1 + 3, top + chip.height + 3)) continue;
          chip.element.style.transform = `translate3d(${Math.round(x0)}px, ${Math.round(top)}px, 0)`;
          chip.element.classList.toggle("left", side < 0);
          taken.push({
            x0: x0 - 3,
            y0: top - 3,
            x1: x1 + 3,
            y1: top + chip.height + 3,
          });
          placed = true;
          break;
        }
      }
      chip.element.classList.toggle("on", placed);
      chip.element.tabIndex = placed && !chip.own ? 0 : -1;
    }
  }
}

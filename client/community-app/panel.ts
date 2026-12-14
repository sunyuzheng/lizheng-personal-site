/**
 * A person on city.lizheng.ai, in words: the card that follows the pointer
 * (name, when they joined, their posts, comments and connections) and the
 * panel that opens when you look at someone, with the same card on top, then
 * their profile and a link to this view, the mix of their ties and the people
 * they know best. On phones the panel is a bottom sheet (sheet.ts).
 */
import { levelOf, beam, strengthOf, interactions } from "./relationships";
import { formatNumber, type Copy } from "./copy";
import { calendar, type Community, type Neighbour } from "./data";
import { pageKey, tagged } from "@shared/outbound";
import { showProjects } from "./projects";
import { profileUrl } from "./source";

export const escapeHtml = (value: string) =>
  value.replace(
    /[&<>"']/g,
    ch =>
      ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;",
      })[ch]!
  );

/** The picture sheet that faces come from (shared with the renderer). */
export interface FaceSheet {
  /** Its address, or "" when there is none. */
  url: string;
  /** Asks for it to be loaded, the first time a face is needed. */
  load(): void;
}

export class PersonPanel {
  /** The person shown, or -1. */
  member = -1;
  private showAll = false;

  constructor(
    private element: HTMLElement,
    private c: Community,
    private t: Copy,
    private faces: FaceSheet,
    private neighbours: (member: number) => Neighbour[],
    private on: {
      /** Someone in the list was chosen. */
      walk(member: number): void;
      close(): void;
      /** The panel's contents changed in place ("more"). */
      changed(): void;
    }
  ) {
    element.addEventListener("click", event => this.click(event));
  }

  name(member: number) {
    return this.c.names[member] || this.t.noName;
  }

  /** The card that follows the pointer: name, when they joined, figures. */
  cardHtml(member: number) {
    return `<b>${escapeHtml(this.name(member))}</b><span>${escapeHtml(this.joined(member))}</span>${this.figuresHtml(member)}`;
  }

  show(member: number) {
    this.member = member;
    this.showAll = false;
    this.render();
  }

  hide() {
    this.member = -1;
    this.element.hidden = true;
  }

  private joined(member: number) {
    const { year, month } = calendar(
      this.c,
      Math.max(0, this.c.joined[member])
    );
    return this.t.joined(year, month);
  }

  /** Posts, comments and the people they are in touch with; zeros left out. */
  private figuresHtml(member: number) {
    const { c, t } = this;
    const shown = (
      [
        [c.posts[member], t.figures.posts],
        [c.comments[member], t.figures.comments],
        [c.degree[member], t.figures.connections],
      ] as const
    ).filter(([value]) => value > 0);
    if (!shown.length) return "";
    return `<span class="figures">${shown
      .map(
        ([value, label]) =>
          `<span class="figure"><b>${formatNumber(value)}</b><small>${escapeHtml(label(value))}</small></span>`
      )
      .join("")}</span>`;
  }

  /** A face from the picture sheet, or the person's initial. */
  private faceHtml(member: number, size: number) {
    const { c } = this;
    const cell = c.avatarCell[member];
    if (cell < 0 || !c.avatars || !this.faces.url) {
      const name = c.names[member];
      const initial = name ? [...name][0].toUpperCase() : "·";
      return `<span class="face" aria-hidden="true">${escapeHtml(initial)}</span>`;
    }
    this.faces.load();
    const { columns, rows } = c.avatars;
    const style = `background-image:url('${this.faces.url}');background-size:${columns * size}px ${rows * size}px;background-position:-${(cell % columns) * size}px -${Math.floor(cell / columns) * size}px`;
    return `<span class="face photo" aria-hidden="true" style="${style}"></span>`;
  }

  private cohort() {
    const { c, member, t } = this;
    const month = c.joined[member];
    const number =
      c.membersByMonth[month] - (month ? c.membersByMonth[month - 1] : 0) - 1;
    const zh = t.htmlLang !== "en";
    const other =
      c.ranked.find(
        i =>
          c.joined[i] === month &&
          i !== member &&
          !!c.names[i] &&
          !!c.linked[i] &&
          !c.staff.has(i)
      ) ??
      c.names.findIndex(
        (name, i) =>
          i !== member &&
          !!name &&
          !!c.linked[i] &&
          !c.staff.has(i) &&
          c.joined[i] === month
      );
    const at = calendar(c, month);
    const joined = t.month(at.year, at.month);
    const note =
      number > 0
        ? zh
          ? `同一个月，另有${formatNumber(number)}人也搬进了这栋楼。`
          : `${formatNumber(number)} other ${number === 1 ? "person" : "people"} joined in ${joined}.`
        : "";
    return `<p class="alone">${t.alone}<br>${note}</p>${other >= 0 ? `<button class="cohort" data-member="${other}">${zh ? "认识一位同月加入的人" : "Meet someone from the same month"} ↗</button>` : ""}`;
  }

  private tie = 0;
  filter(tie: number) {
    this.tie = tie;
    this.showAll = false;
    this.renderContacts();
    const body = this.element.querySelector<HTMLElement>(".panel-body")!;
    body.querySelector<HTMLElement>(".projects")!.hidden = !!tie;
    body.scrollTop = 0;
    this.on.changed();
  }
  private renderContacts() {
    const { c, t, member } = this;
    const list = this.neighbours(member);
    const neighbours = this.tie
      ? list.filter(({ pair }) => levelOf(c, pair) === this.tie)
      : list;
    const total = neighbours.length;
    const shown = this.showAll ? neighbours : neighbours.slice(0, 40);
    const rows = shown
      .map(({ member: other, pair }) => {
        const since = calendar(c, c.pairFirst[pair]);
        const count = interactions(c, pair);
        const style = beam(strengthOf(c, pair));
        const total =
          t.htmlLang === "en"
            ? count + (count === 1 ? " interaction" : " interactions")
            : count + " 次互动";

        const detail = [
          t.pairDetail(c.pairComments[pair], c.likes[pair]),
          t.since(since.year, since.month),
        ]
          .filter(Boolean)
          .join(" · ");
        return `<li><button type="button" data-member="${other}">${this.faceHtml(other, 26)}<span><span class="who">${escapeHtml(this.name(other))}${c.staff.has(other) ? `<span class="badge">${t.staff}</span>` : ""}</span><span class="detail">${escapeHtml(detail)}</span></span><span class="kind" style="--beam:rgba(${style.rgb},${style.alpha});--weight:${style.width}px">${total}</span></button></li>`;
      })
      .join("");
    this.element.querySelector(".contacts")!.innerHTML = `
        ${total ? `<h3>${this.tie ? (t.htmlLang === "en" ? "Interactions · " : "互动 ") + t.ties[this.tie - 1] : t.closest}</h3><ul class="people">${rows}</ul>` : ""}
        ${!this.showAll && total > shown.length ? `<button type="button" class="text-button more" data-more>${t.more(total - shown.length)}</button>` : ""}
`;
  }
  private render() {
    const { c, t, member } = this;
    const profile = c.linked[member]
      ? `<a href="${escapeHtml(tagged(profileUrl(c.linked[member]), pageKey(location.pathname, location.hostname)))}" target="_blank" rel="noopener">${t.profile} ↗</a>`
      : "<span></span>";
    this.element.innerHTML = `
      <button type="button" class="sheet-handle" aria-expanded="false" aria-label="${t.sheet.expand}"></button>
      <div class="panel-head">
        <button type="button" class="text-button panel-close" data-close>${t.close}</button>
        <div class="person">
          ${this.faceHtml(member, 52)}
          <div>
            <h2>${escapeHtml(this.name(member))}${c.staff.has(member) ? `<span class="badge">${t.staff}</span>` : ""}</h2>
            <p>${escapeHtml(this.joined(member))}</p>
          </div>
        </div>
        ${this.figuresHtml(member)}
        ${!c.degree[member] ? this.cohort() : ""}
        <div class="panel-actions">${profile}<button type="button" class="text-button" data-share>${t.share}</button></div>
      </div>
      <div class="panel-body">
        <section class="projects"></section>
        <div class="contacts"></div>
      </div>`;
    this.tie = 0;
    this.renderContacts();
    this.element.hidden = false;
    if (c.posts[member] > 0)
      void showProjects(
        this.element.querySelector(".projects")!,
        c.linked[member],
        t.htmlLang !== "en",
        this.on.changed
      );
  }

  private click(event: MouseEvent) {
    const target = event.target as HTMLElement;
    const person = target.closest<HTMLElement>("[data-member]");
    if (person) {
      this.on.walk(Number(person.dataset.member));
    } else if (target.closest("[data-close]")) {
      this.on.close();
    } else if (target.closest("[data-more]")) {
      this.showAll = true;
      this.renderContacts();
      this.on.changed();
    } else {
      const share = target.closest<HTMLButtonElement>("[data-share]");
      if (!share) return;
      const url = `${location.origin}${location.pathname}#${this.c.linked[this.member]}`;
      navigator.clipboard?.writeText(url).then(
        () => {
          share.textContent = this.t.copied;
          setTimeout(() => (share.textContent = this.t.share), 1600);
        },
        () => {}
      );
    }
  }
}

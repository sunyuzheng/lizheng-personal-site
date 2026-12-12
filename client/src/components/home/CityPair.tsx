import { useLayoutEffect, useRef, type RefObject } from "react";
import { calendar, type Community } from "../../../community-app/data";
import { COPY, type Lang } from "../../../community-app/copy";
import type { SkylinePair } from "../../../community-app/embed";
import { TINT } from "../../../community-app/relationships";

export function CityPair({
  intro,
  lang,
  data,
  aside,
  button,
  hold,
  open,
}: {
  intro: SkylinePair & { leaving: boolean };
  lang: Lang;
  data: Community;
  aside: boolean;
  button: RefObject<HTMLButtonElement | null>;
  hold: (held: boolean) => void;
  open: (member: number) => void;
}) {
  const host = useRef<HTMLDivElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const { source, target, pair } = intro;
  const t = COPY[lang];
  const en = lang === "en";
  const comments = data.pairComments[pair],
    likes = data.likes[pair];
  const stats = t.pairDetail(comments, likes);
  const date = (index: number) => {
    const { year, month } = calendar(data, index);
    return t.month(year, month);
  };

  // Give each name its own part of the skyline. Wide labels extend away
  // from one another; neither can cover the other window or the gold arc.
  useLayoutEffect(() => {
    const el = host.current!;
    const mid = (source.x + target.x) / 2;
    const width = el.clientWidth;
    const split = Math.min(width - 94, Math.max(94, mid));
    const labels = el.querySelectorAll<HTMLButtonElement>(".pair-name");
    [source, target].forEach(({ x, y }, i) => {
      const start = x < mid ? 8 : split + 4;
      const end = x < mid ? split - 4 : width - 8;
      const name = labels[i];
      name.style.maxWidth = end - start + "px";
      const left = Math.max(
        start,
        Math.min(end - name.offsetWidth, x - name.offsetWidth / 2)
      );
      name.style.left = left + "px";
      name.style.top = y + 17 + "px";
      name.style.setProperty(
        "--stem",
        Math.max(9, Math.min(name.offsetWidth - 9, x - left)) + "px"
      );
    });
    el.style.setProperty("--mid", mid + "px");
  }, [source, target]);
  const release = () => {
    if (
      !dialog.current?.open &&
      !host.current?.contains(document.activeElement)
    )
      hold(false);
  };
  const show = () => {
    if (intro.leaving) return;
    hold(true);
    dialog.current?.showModal();
  };
  const first = data.pairFirst[pair],
    last = data.pairLast[pair];
  return (
    <div
      ref={host}
      className={
        "city-crossing" +
        (intro.leaving ? " leaving" : "") +
        (aside ? " aside" : "")
      }
      onPointerEnter={e => {
        if (e.pointerType === "mouse") hold(true);
      }}
      onPointerLeave={release}
      onFocus={() => hold(true)}
      onBlur={e => {
        if (!e.currentTarget.contains(e.relatedTarget) && !dialog.current?.open)
          hold(false);
      }}
    >
      {[source, target].map(({ member }, i) => (
        <button
          key={member}
          type="button"
          className={"pair-name " + (i ? "city-peer" : "city-guest")}
          onClick={() => open(member)}
        >
          <span className="who">{data.names[member]}</span>
          <span aria-hidden="true">↗</span>
        </button>
      ))}
      <button
        className="city-pair-stats"
        type="button"
        ref={button}
        aria-haspopup="dialog"
        onClick={show}
        aria-label={
          data.names[source.member] +
          " · " +
          data.names[target.member] +
          " · " +
          stats
        }
      >
        <span>{stats}</span>
        <span aria-hidden="true">›</span>
      </button>
      <dialog
        ref={dialog}
        className="network-key city-pair-detail"
        aria-labelledby="pair-title"
        onClick={e => {
          if (e.target === e.currentTarget) dialog.current?.close();
        }}
        onClose={() => hold(false)}
      >
        <div className="key-body">
          <header>
            <h2 id="pair-title">
              {en ? "Their interactions" : "两个人的来往"}
            </h2>
            <button
              className="pair-close"
              type="button"
              aria-label={en ? "Close" : "关闭"}
              onClick={() => dialog.current?.close()}
            >
              ×
            </button>
          </header>
          <div className="pair-total">{stats}</div>
          <div className="pair-dates">
            <span style={{ color: "rgb(" + TINT[data.tie[pair]] + ")" }}>
              {t.ties[data.tie[pair] - 1]}
            </span>
            <span>
              {first === last
                ? date(first)
                : en
                  ? "First " + date(first) + " · Last " + date(last)
                  : "首次 " + date(first) + " · 最近 " + date(last)}
            </span>
          </div>
          <div className="pair-members">
            {[source, target].map(({ member }) => (
              <button
                key={member}
                type="button"
                className="pair-member"
                onClick={() => {
                  dialog.current?.close();
                  open(member);
                }}
              >
                <span className="who">{data.names[member]}</span>
                <span>
                  {en
                    ? "Joined " + date(data.joined[member])
                    : date(data.joined[member]) + "加入"}
                </span>
                <span aria-hidden="true">→</span>
              </button>
            ))}
          </div>
          <small>{t.noteSource}</small>
        </div>
      </dialog>
    </div>
  );
}

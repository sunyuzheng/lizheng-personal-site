import { placeLabel } from "../../../community-app/place-label";
import { useLayoutEffect, useRef, type RefObject } from "react";
import { type Community } from "../../../community-app/data";
import { COPY, type Lang } from "../../../community-app/copy";
import type { SkylineGuest } from "../../../community-app/embed";

export function CityGuest({
  intro,
  lang,
  data,
  button,
  pressed,
  open,
}: {
  intro: SkylineGuest & { leaving: boolean };
  lang: Lang;
  data: Community;
  button: RefObject<HTMLButtonElement | null>;
  pressed: RefObject<boolean>;
  open: (member: number) => void;
}) {
  const host = useRef<HTMLDivElement>(null);

  const { source } = intro;
  useLayoutEffect(() => {
    const el = host.current!,
      label = button.current!;
    const position = () => {
      const { left, top } = placeLabel(
        source.x,
        source.y,
        el.clientWidth,
        el.clientWidth < 700 ? 56 : 6,
        intro.shore,
        label.offsetWidth,
        label.offsetHeight,
        intro.curves
      );
      label.style.left = left + "px";
      label.style.top = top + "px";
      label.toggleAttribute("data-above", top < source.y);
      label.toggleAttribute(
        "data-side",
        source.x < left || source.x > left + label.offsetWidth
      );
      label.style.setProperty("--stem", source.x - left + "px");
    };
    position();
    const observer = new ResizeObserver(position);
    observer.observe(label);
    return () => observer.disconnect();
  }, [intro, source, button]);
  return (
    <div
      ref={host}
      className={"city-crossing" + (intro.leaving ? " leaving" : "")}
    >
      <button
        ref={button}
        type="button"
        disabled={intro.leaving}
        aria-label={
          data.names[source.member] +
          " · " +
          COPY[lang].connected(data.degree[source.member])
        }
        onTouchStart={() => {
          pressed.current = true;
        }}
        onTouchEnd={() => {
          pressed.current = false;
        }}
        onTouchCancel={() => {
          pressed.current = false;
        }}
        onClick={() => open(source.member)}
      >
        <b>{data.names[source.member]}</b>
        <span>
          {lang === "en"
            ? data.degree[source.member] + " people"
            : COPY[lang].connected(data.degree[source.member])}{" "}
          →
        </span>
      </button>
    </div>
  );
}

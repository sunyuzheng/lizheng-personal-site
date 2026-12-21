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
  under,
}: {
  intro: SkylineGuest & { leaving: boolean };
  lang: Lang;
  data: Community;
  button: RefObject<HTMLButtonElement | null>;
  pressed: RefObject<boolean>;
  open: (member: number) => void;
  /** On the first screen: the page's opening sentence, above the picture. The name stays under it. */
  under?: RefObject<HTMLElement | null>;
}) {
  const host = useRef<HTMLDivElement>(null);

  const { source } = intro;
  useLayoutEffect(() => {
    const el = host.current!,
      label = button.current!;
    const position = () => {
      const { left, top: placed } = placeLabel(
        source.x,
        source.y,
        el.clientWidth,
        el.clientWidth < 700 ? 56 : 6,
        intro.shore,
        label.offsetWidth,
        label.offsetHeight,
        intro.curves,
        // On a phone's first screen the name keeps the page's margin, as everything else there
        // does (6vw: the picture is as wide as the screen).
        under && el.clientWidth < 700 ? Math.round(el.clientWidth * 0.06) : 9
      );
      // Where a short picture leaves the name no free place, it goes over its light whatever
      // is above; and on a phone the picture's top stands a little into the sentence's room.
      const said = under?.current?.getBoundingClientRect().bottom;
      const top =
        said === undefined
          ? placed
          : Math.max(placed, said - el.getBoundingClientRect().top + 14);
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
  }, [intro, source, button, under]);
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

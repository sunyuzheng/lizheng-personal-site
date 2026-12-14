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
      const left = Math.max(
        8,
        Math.min(
          el.clientWidth - label.offsetWidth - 8,
          source.x - label.offsetWidth / 2
        )
      );
      label.style.left = left + "px";
      label.style.top = source.y + 16 + "px";
      label.style.setProperty("--stem", source.x - left + "px");
    };
    position();
    const observer = new ResizeObserver(position);
    observer.observe(label);
    return () => observer.disconnect();
  }, [source, button]);
  return (
    <div
      ref={host}
      className={"city-crossing" + (intro.leaving ? " leaving" : "")}
    >
      <button
        ref={button}
        type="button"
        disabled={intro.leaving}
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
        <span>{COPY[lang].connected(data.degree[source.member])} →</span>
      </button>
    </div>
  );
}

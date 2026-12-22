import type { Lang } from "@/contexts/LanguageContext";
import { useEffect, useRef, type MouseEvent, type PointerEvent } from "react";
import type { WallDoor } from "../../../wall-app/embed";
import { HOME_COPY, LINKS, SECTION } from "./content";
import { Arrow, Phrases } from "./parts";
import { ext } from "@/lib/outbound";
import { memberHash } from "@shared/member-lenses";

/**
 * What the city's people have made, right under the city: the homepage's way into the project
 * wall (www.lizheng.ai/wall, docs/project-wall.md). The hero says 学点真本事，做点真东西 in
 * words; here the second half is cut out of the night, and members' project pictures drift
 * behind it. Pointing at the words pushes the door ajar; a click goes through a stroke, and the
 * wall opens already inside.
 *
 * These are members' projects, not Yuzheng's: the chapter says so, and on the wall every picture
 * carries its maker's name.
 *
 * The drawing code and the pictures load only when the chapter nears the screen
 * (client/wall-app/embed.ts). Before that, and where they cannot load, the band is empty night
 * and the line and the link under it still say what is behind it.
 */
export default function Wall({
  lang,
  onFind,
}: {
  lang: Lang;
  onFind?: () => void;
}) {
  const t = HOME_COPY[lang].wall;
  const map = lang === "en" ? LINKS.connectionsEn : LINKS.connections;
  const destination = map + "#projects";
  const boxRef = useRef<HTMLAnchorElement>(null);
  const wallRef = useRef<HTMLCanvasElement>(null);
  const maskRef = useRef<HTMLCanvasElement>(null);
  const ruleRef = useRef<HTMLDivElement>(null);
  const footRef = useRef<HTMLDivElement>(null);
  const doorRef = useRef<WallDoor | null>(null);

  useEffect(() => {
    const box = boxRef.current;
    const wall = wallRef.current;
    const mask = maskRef.current;
    const rule = ruleRef.current;
    if (!box || !wall || !mask || !rule) return;
    let cancelled = false;
    const observer = new IntersectionObserver(
      entries => {
        if (!entries.some(entry => entry.isIntersecting)) return;
        observer.disconnect();
        import("../../../wall-app/embed")
          .then(({ mountWallDoor }) => {
            if (cancelled) return;
            doorRef.current = mountWallDoor({
              box,
              wall,
              mask,
              lang,
              side: footRef.current,
              column() {
                const band = box.getBoundingClientRect();
                const column = rule.getBoundingClientRect();
                return [column.left - band.left, column.right - band.left];
              },
            });
          })
          .catch(() => {});
      },
      { rootMargin: "600px 0px" }
    );
    observer.observe(box);
    // Back from the wall with the browser's Back button: the words stand again.
    const onShow = (event: PageTransitionEvent) => {
      if (event.persisted) doorRef.current?.reset();
    };
    window.addEventListener("pageshow", onShow);
    return () => {
      cancelled = true;
      observer.disconnect();
      window.removeEventListener("pageshow", onShow);
      doorRef.current?.destroy();
      doorRef.current = null;
    };
  }, [lang]);

  // A plain click goes through the words first; with a modifier key the link opens as any link.
  const enter = (event: MouseEvent<HTMLAnchorElement>) => {
    const door = doorRef.current;
    if (
      !door ||
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    )
      return;
    event.preventDefault();
    const href = event.currentTarget.href;
    void door.open().then(() => window.location.assign(href));
  };
  const ajar = (on: boolean) => (event: PointerEvent) => {
    if (event.pointerType === "mouse") doorRef.current?.ajar(on);
  };

  return (
    <section className="sec wall-sec" id={SECTION.wall}>
      <div className="wrap">
        <div className="eyebrow">{t.eyebrow}</div>
        <h2 className="sr-only">{t.title}</h2>
        {/* The text column's edges, for placing the words. */}
        <div className="wall-rule" ref={ruleRef} aria-hidden="true" />
      </div>
      <div className="wall-band">
        <a
          className="wall-door"
          href={destination}
          ref={boxRef}
          aria-label={t.enter}
          onClick={enter}
          onPointerEnter={ajar(true)}
          onPointerLeave={ajar(false)}
        >
          <canvas ref={wallRef} aria-hidden="true" />
          <canvas ref={maskRef} aria-hidden="true" />
        </a>
        <div className="wall-foot" ref={footRef}>
          <p>
            <Phrases text={t.caption[0]} />
            <br />
            <Phrases text={t.caption[1]} />
          </p>
          <div className="wall-actions">
            <a className="btn btn-ivory" href={destination}>
              {t.enter} <Arrow />
            </a>
            {onFind ? (
              <button className="lz-link" type="button" onClick={onFind}>
                {lang === "en" ? "Find makers in the city" : "在社区地图里找作者"} ↑
              </button>
            ) : (
              // The skyline on this page has no lenses: the full map lights the makers' windows.
              <a className="lz-link" {...ext(map + memberHash("makers"))}>
                {lang === "en" ? "Find makers in the city" : "在社区地图里找作者"}{" "}
                <Arrow />
              </a>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

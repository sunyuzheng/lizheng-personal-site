import { useEffect, useRef, useState } from "react";
import { FOCUS, TINT } from "../../../community-app/relationships";
import { mountHarbour } from "./harbour-motion";
import threads from "./harbour-paths.json";
import type { Lang } from "@/contexts/LanguageContext";
import { ext } from "@/lib/outbound";
import { HOME_COPY, LINKS, SECTION } from "./content";
import { Arrow, SectionLink } from "./parts";

// React 18 does not know the camelCase prop.
const PRIORITY = { fetchpriority: "high" } as Record<string, string>;

const path = (p: number[]) =>
  "M" + p[0] + " " + p[1] + "C" + p.slice(2).join(" ");

// Complete still for reduced motion, server rendering and non-Canvas browsers.
function Crossings({ size }: { size: keyof typeof threads }) {
  const { width, height, scenes } = threads[size];
  const { arc, level, branches } = scenes[0];
  const unit = size === "wide" ? 1 : 1.45;
  return (
    <svg
      className={size}
      aria-hidden="true"
      viewBox={`0 0 ${width} ${height}`}
      preserveAspectRatio="none"
      fill="none"
      stroke={"rgb(" + TINT[level] + ")"}
      strokeWidth={unit * (1.4 + 0.3 * level)}
    >
      {branches.map(([tier, ...p], i) => (
        <path
          key={i}
          stroke={"rgb(" + TINT[tier] + ")"}
          opacity=".7"
          strokeWidth={unit * (0.85 + 0.2 * tier)}
          d={path(p)}
        />
      ))}
      <path d={path(arc)} opacity=".16" strokeWidth="11" />
      <path d={path(arc)} />
      <circle
        cx={arc[0]}
        cy={arc[1]}
        r={12 * unit}
        stroke={"rgb(" + FOCUS + ")"}
        strokeWidth={2.2 * unit}
      />
    </svg>
  );
}

export default function Hero({
  lang,
  members,
}: {
  lang: Lang;
  members: number;
}) {
  const t = HOME_COPY[lang].hero;
  const en = lang === "en";
  const canvas = useRef<HTMLCanvasElement>(null);
  const motion = useRef<ReturnType<typeof mountHarbour>>(null);
  const [crossing, setCrossing] = useState(threads.wide.scenes[0].link);
  const [paused, setPaused] = useState(false);
  useEffect(() => {
    motion.current = mountHarbour(canvas.current!, threads, setCrossing);
    return () => {
      motion.current?.destroy();
      motion.current = null;
    };
  }, []);
  return (
    <section className="hero" id={SECTION.hero}>
      <div className="hero-copy">
        <h1>
          {t.title[0]}
          {en && " "}
          <span>{t.title[1]}</span>
        </h1>
        <div className="hero-author">
          <img
            src="/home/portrait-thinking.webp"
            alt={en ? "Yuzheng Sun" : "孙煜征"}
            width={1254}
            height={1254}
            decoding="async"
          />
          <div className="lede">
            <p>{t.intro}</p>
            <SectionLink to={SECTION.wall}>
              {t.projects} <Arrow />
            </SectionLink>
          </div>
        </div>
        <div className="hero-actions">
          <a {...ext(LINKS.community)} data-hero-join="">
            {t.primary}
          </a>
          <SectionLink to={SECTION.talks}>
            {t.secondary} <Arrow />
          </SectionLink>
        </div>
      </div>
      <a
        className="hero-city"
        {...ext((en ? LINKS.connectionsEn : LINKS.connections) + crossing)}
      >
        <picture>
          <source
            media="(max-width: 860px)"
            srcSet="/home/harbour-mobile.webp"
          />
          <img
            src="/home/harbour.webp"
            alt=""
            width={2560}
            height={1600}
            {...PRIORITY}
          />
        </picture>
        <Crossings size="wide" />
        <Crossings size="narrow" />
        <canvas className="harbour-motion" ref={canvas} aria-hidden="true" />
        <span className="map-label">
          <span className="map-beacon" aria-hidden="true" />
          <span>
            <strong>
              {en ? "Open the city map" : "打开社区地图"} <Arrow />
            </strong>
            <span>
              <b>{members.toLocaleString("en-US")}</b>
              {en ? " members, one window each" : "位成员，一人一扇窗"}
            </span>
          </span>
        </span>
      </a>
      <button
        className="harbour-toggle"
        type="button"
        aria-label={
          paused
            ? en
              ? "Play city animation"
              : "播放城市动画"
            : en
              ? "Pause city animation"
              : "暂停城市动画"
        }
        onClick={() => {
          motion.current?.setPaused(!paused);
          setPaused(!paused);
        }}
      >
        <svg
          viewBox="0 0 32 32"
          width="32"
          height="32"
          fill="currentColor"
          aria-hidden="true"
        >
          <path
            d={
              paused
                ? "M12 9L23 16L12 23Z"
                : "M11 10h3.5v12H11zM18 10h3.5v12H18z"
            }
          />
        </svg>
      </button>
    </section>
  );
}

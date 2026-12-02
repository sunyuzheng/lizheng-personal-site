import type { Lang } from "@/contexts/LanguageContext";
import { withLanguage } from "@/lib/language-url";
import type { ReactNode } from "react";
import { Link } from "wouter";
import { HOME_COPY, type Scene } from "./content";
import { EXTERNAL } from "./parts";

function SceneLink({
  scene,
  lang,
  className,
  children,
}: {
  scene: Scene;
  lang: Lang;
  className: string;
  children: ReactNode;
}) {
  return scene.href.startsWith("/") ? (
    <Link className={className} href={withLanguage(scene.href, lang)}>
      {children}
    </Link>
  ) : (
    <a className={className} href={scene.href} {...EXTERNAL}>
      {children}
    </a>
  );
}

/**
 * Real photographs of Yuzheng on stage, standing still: the fullest room large,
 * the other three beside it. They open in place under the names of those who
 * have had him in (Proof), as the evidence for them, so each caption begins
 * with whose room it is, set like those names. Every one opens where that room
 * can be seen. While closed they are out of sight, where a lazy picture is not
 * fetched; `wanted` fetches them, as the reader goes to open them.
 * (Until 2026-11-09 they drifted past in a strip; until 2026-12-01 they were a
 * section of their own after the quotations, then stood open under the names.)
 */
export default function Scenes({
  lang,
  wanted,
}: {
  lang: Lang;
  wanted: boolean;
}) {
  const copy = HOME_COPY[lang];
  const [lead, ...rest] = copy.scenes;
  return (
    <div className="scenes-grid" role="group" aria-label={copy.scenesLabel}>
        <SceneLink scene={lead} lang={lang} className="scene lead">
          <figure>
            <img
              src={lead.image}
              alt={lead.alt}
              width={1280}
              height={720}
              loading={wanted ? "eager" : "lazy"}
              decoding="async"
            />
            <figcaption>
              <b>{lead.where}</b>
              {lead.caption}
            </figcaption>
          </figure>
        </SceneLink>
        <ul className="scene-list">
          {rest.map(scene => (
            <li key={scene.image}>
              <SceneLink scene={scene} lang={lang} className="scene">
                <img
                  src={scene.image}
                  alt={scene.alt}
                  width={1280}
                  height={720}
                  loading={wanted ? "eager" : "lazy"}
                  decoding="async"
                />
                <span>
                  <b>{scene.where}</b>
                  {scene.caption}
                </span>
              </SceneLink>
            </li>
          ))}
        </ul>
    </div>
  );
}

import type { Lang } from "@/contexts/LanguageContext";
import { withLanguage } from "@/lib/language-url";
import { Fragment } from "react";
import { Link } from "wouter";
import { HOME_COPY } from "./content";
import { Arrow, Phrases, StoryLines } from "./parts";
import { ext } from "@/lib/outbound";

export interface CareerStep {
  org: string;
  /** Latin organization names use the numeral serif. */
  latin: boolean;
  role: readonly string[];
  /** The one thing said of the place where it has a single short line (the homepage's columns). */
  brief?: string;
}

/**
 * The career timeline band. The last step is highlighted as the present.
 * About passes its own, more detailed steps. On the homepage the band is the
 * first of three parts under the hero that are told one way: a modest sentence
 * about what he can offer (he has stood in different places) with the names
 * under it. `told` sets that sentence over the path, and under the path the way
 * to About, which tells it in full. About sets the sentence as he said it
 * (`story`) over its own steps, with no way on. `invest` adds one line after
 * the last step: the companies he invests in, each opening its own site.
 */
export default function CareerPath({
  lang,
  steps = HOME_COPY[lang].career.steps,
  id,
  told = false,
  story,
  invest = told,
}: {
  lang: Lang;
  steps?: readonly CareerStep[];
  id?: string;
  told?: boolean;
  story?: readonly string[];
  invest?: boolean;
}) {
  const t = HOME_COPY[lang].career;
  const lines = story ?? (told ? t.story : undefined);
  const path = (
    <ol className="lz-cpath">
      {steps.map((step, index) => (
        <li
          key={step.org}
          className={index === steps.length - 1 ? "now" : undefined}
        >
          <b className={step.latin ? "lat" : undefined}>{step.org}</b>
          {/* Each line of a role is a line of its own under the name. Where the three parts stand
              as three columns (a wide window), a place is one line: the role, or the one thing
              kept of a longer one (`brief`), beside the name. */}
          <span className={step.brief ? "has-brief" : undefined}>
            {step.role.map(line => (
              <span key={line} className="rl">
                <Phrases text={line} />
              </span>
            ))}
            {step.brief && <span className="brief">{step.brief}</span>}
          </span>
        </li>
      ))}
      {invest && (
        <li className="invest">
          <b>{t.invest.label}</b>
          <span>
            {t.invest.list.map((item, index) => (
              <Fragment key={item.name}>
                {index > 0 && <i>{t.invest.sep}</i>}
                <a {...ext(item.href)}>
                  {item.name}
                </a>
              </Fragment>
            ))}
          </span>
        </li>
      )}
    </ol>
  );
  if (lines)
    return (
      <section className="lz-career told" aria-label={t.label} id={id}>
        <div className="wrap">
          <h2 className="beat-line">
            <StoryLines lines={lines} />
          </h2>
          {path}
          {told && (
            <Link
              className="lz-link to-about"
              href={withLanguage("/about", lang)}
            >
              {t.more} <Arrow />
            </Link>
          )}
        </div>
      </section>
    );
  return (
    <section className="lz-career" aria-label={t.label} id={id}>
      <div className="wrap">
        <div className="lz-career-head">
          <b>{t.title}</b>
          <span>{t.line}</span>
        </div>
        {path}
      </div>
    </section>
  );
}

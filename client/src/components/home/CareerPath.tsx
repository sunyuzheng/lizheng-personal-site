import type { Lang } from "@/contexts/LanguageContext";
import { Fragment } from "react";
import { HOME_COPY } from "./content";
import { EXTERNAL, Phrases, StoryLines } from "./parts";

export interface CareerStep {
  org: string;
  /** Latin organization names use the numeral serif. */
  latin: boolean;
  role: readonly string[];
}

/**
 * The career timeline band. The last step is highlighted as the present.
 * About passes its own, more detailed steps. On the homepage the band is the
 * first of three parts under the hero that are told one way: a modest sentence
 * about what he can offer (he has stood in different places) with the names
 * under it. `told` sets that sentence over the path, and adds one line after
 * its last step: the companies he invests in, each opening its own site.
 */
export default function CareerPath({
  lang,
  steps = HOME_COPY[lang].career.steps,
  id,
  told = false,
}: {
  lang: Lang;
  steps?: readonly CareerStep[];
  id?: string;
  told?: boolean;
}) {
  const t = HOME_COPY[lang].career;
  const path = (
    <ol className="lz-cpath">
      {steps.map((step, index) => (
        <li
          key={step.org}
          className={index === steps.length - 1 ? "now" : undefined}
        >
          <b className={step.latin ? "lat" : undefined}>{step.org}</b>
          {/* Each line of a role is a line of its own under the name; where the three parts stand
              as three columns (a wide window), the lines run on beside the name. */}
          <span>
            {step.role.map(line => (
              <span key={line} className="rl">
                <Phrases text={line} />
              </span>
            ))}
          </span>
        </li>
      ))}
      {told && (
        <li className="invest">
          <b>{t.invest.label}</b>
          <span>
            {t.invest.list.map((item, index) => (
              <Fragment key={item.name}>
                {index > 0 && <i>{t.invest.sep}</i>}
                <a href={item.href} {...EXTERNAL}>
                  {item.name}
                </a>
              </Fragment>
            ))}
          </span>
        </li>
      )}
    </ol>
  );
  if (told)
    return (
      <section className="lz-career told" aria-label={t.label} id={id}>
        <div className="wrap">
          <h2 className="beat-line">
            <StoryLines lines={t.story} />
          </h2>
          {path}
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

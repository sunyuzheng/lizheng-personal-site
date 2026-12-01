import type { Lang } from "@/contexts/LanguageContext";
import { Fragment } from "react";
import { HOME_COPY } from "./content";
import { Phrases } from "./parts";

export interface CareerStep {
  org: string;
  /** Latin organization names use the numeral serif. */
  latin: boolean;
  role: readonly string[];
}

/**
 * The career timeline band. The last step is highlighted as the present.
 * About passes its own, more detailed steps. On the homepage the band opens a
 * story told in three sentences under the hero (where he has worked, who now
 * asks him in, what peers say): `told` sets its own line as the first of them,
 * in the face and size of the two that follow, with the path as its evidence.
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
          <span>
            {step.role.map((line, lineIndex) => (
              <Fragment key={line}>
                {lineIndex > 0 && <br />}
                <Phrases text={line} />
              </Fragment>
            ))}
          </span>
        </li>
      ))}
    </ol>
  );
  if (told)
    return (
      <section className="lz-career told" aria-label={t.label} id={id}>
        <div className="wrap">
          <h2 className="beat-line">
            <Phrases text={t.story} />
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

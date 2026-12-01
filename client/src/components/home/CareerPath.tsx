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
 * About passes its own, more detailed steps. On the homepage the band is the
 * first of three answers under the hero (what he has done, who has had him in,
 * who vouches for him): `asked` sets its question as a heading in the same
 * left column as the two that follow, with the answer beside it.
 */
export default function CareerPath({
  lang,
  steps = HOME_COPY[lang].career.steps,
  id,
  asked = false,
}: {
  lang: Lang;
  steps?: readonly CareerStep[];
  id?: string;
  asked?: boolean;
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
  if (asked)
    return (
      <section className="lz-career asked" aria-label={t.label} id={id}>
        <div className="wrap">
          <h2>{t.question}</h2>
          <div className="lz-career-answer">
            <p>{t.line}</p>
            {path}
          </div>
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

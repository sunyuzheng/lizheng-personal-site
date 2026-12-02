import type { Lang } from "@/contexts/LanguageContext";
import { HOME_COPY } from "./content";
import { Phrases, StoryLines } from "./parts";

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
 * under it. `told` sets that sentence over the path.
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
          {/* Each line of a role is a line of its own under the name; where the three parts are
              set as rows (a wide window), the lines run on after the name. */}
          <span>
            {step.role.map(line => (
              <span key={line} className="rl">
                <Phrases text={line} />
              </span>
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

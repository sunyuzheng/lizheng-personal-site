import type { Lang } from "@/contexts/LanguageContext";
import { HOME_COPY } from "./content";

/**
 * The places that have had him in to speak or to train, as names: America's companies in one
 * row, China's in the next, the universities in the third, then 等 for the rest. The homepage
 * sets them under its second sentence (Proof), About in its chapter on the same.
 */
export default function Roster({ lang }: { lang: Lang }) {
  const t = HOME_COPY[lang].proof;
  return (
    <div className="roster">
      {t.orgRows.map((row, index) => (
        <p key={row[0][0]}>
          {row.map(([name, script], at) => {
            const mark = (
              <span key={name} className={script === "zh" ? "o zh" : "o"}>
                {name}
              </span>
            );
            // 等 keeps to the last name: it never starts a line of its own.
            return index === t.orgRows.length - 1 && at === row.length - 1 ? (
              <span key={name} className="last">
                {mark}
                <span className="etc">{t.orgsMore}</span>
              </span>
            ) : (
              mark
            );
          })}
        </p>
      ))}
    </div>
  );
}

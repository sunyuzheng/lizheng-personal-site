import type { Lang } from "@/contexts/LanguageContext";
import { withLanguage } from "@/lib/language-url";
import { Link } from "wouter";
import { HOME_COPY } from "./content";
import { Arrow, EXTERNAL, StoryLines } from "./parts";
import Peers from "./Peers";
import Scenes from "./Scenes";

/**
 * Under the career band, the other two of three parts told one way (Yuzheng, 2026-12-01). Each
 * opens with a modest sentence that is there for the reader: he has stood in different places
 * (the band), is asked into different rooms, and is spoken of from different seats, so he can
 * offer more than one view. The sentence names kinds; under it stand the names, at an
 * unassuming size, and they do the rest. Nothing here says what to conclude.
 *
 * The rooms: the sentence, the places in two rows (America; China and the university), the way
 * to the slides; beside them, on the column the smaller pictures stand in, the conference he
 * co-organizes; under both, the pictures. The peers: each signed by position first, since the
 * sentence is about where they sit, then name, then their words.
 *
 * How it got here: labels by kind made a reader work out what each piece was for; question
 * headings answered a function and set no narrative; a story of three plain statements with the
 * names set very large said it too directly. Each part still ends in a way to look for oneself.
 * The figures (followers, members, learners) are not repeated here (2026-10-29).
 */
export default function Proof({ lang }: { lang: Lang }) {
  const t = HOME_COPY[lang].proof;
  return (
    <section className="proof" aria-label={t.label}>
      <div className="wrap">
        <div className="beat invited">
          <h2 className="beat-line">
            <StoryLines lines={t.invited} />
          </h2>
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
                  return index === t.orgRows.length - 1 &&
                    at === row.length - 1 ? (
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
          {/* The way to look for oneself, under the names. */}
          <Link className="lz-link beat-more" href={withLanguage("/decks", lang)}>
            {t.orgsLink} <Arrow />
          </Link>
          <Scenes lang={lang} />
          {/* Another kind of room: a conference he co-organizes. Beside the names on a laptop,
              under the pictures on a phone. */}
          <div className="cohost">
            <span className="role">{t.cohost.label}</span>
            <p>
              <span className="o">{t.cohost.name}</span>
              <span className="note">
                {t.cohost.note.map(part => (
                  <span key={part}>{part}</span>
                ))}
              </span>
            </p>
            <a className="lz-link" href={t.cohost.href} {...EXTERNAL}>
              {t.cohost.link} <Arrow />
            </a>
          </div>
        </div>
        <div className="beat peers">
          <h2 className="beat-line">
            <StoryLines lines={t.peers} />
          </h2>
          <Peers lang={lang} />
        </div>
      </div>
    </section>
  );
}

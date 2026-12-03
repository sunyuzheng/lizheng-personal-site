import type { Lang } from "@/contexts/LanguageContext";
import { withLanguage } from "@/lib/language-url";
import { track } from "@vercel/analytics";
import { useRef, useState, type MouseEvent } from "react";
import { flushSync } from "react-dom";
import { Link } from "wouter";
import { HOME_COPY } from "./content";
import { Arrow, Expand, EXTERNAL, Fold, StoryLines } from "./parts";
import Peers from "./Peers";
import Scenes from "./Scenes";

/**
 * Under the career band, the other two of three parts told one way (Yuzheng, 2026-12-01). Each
 * opens with a modest sentence that is there for the reader: he has stood in different places
 * (the band), is asked into different rooms, and is spoken of from different seats, so he can
 * offer more than one view. The sentence names kinds; under it stand the names, at an
 * unassuming size, and they do the rest. Nothing here says what to conclude.
 *
 * The three parts together introduce him, and take about one screen (Yuzheng, 2026-12-01: 「尽量
 * 一屏」, so that a visitor soon reaches the city, the wall and the questions below). So each of
 * the two parts here is, at a glance, what the band is: a sentence over one row of names (the
 * places, with the conference he co-organizes under them; the four who speak of him, by name and
 * position). What supports the names opens in place for whoever wants it: the pictures of the
 * rooms and the ways to look further, and what the four said, in full.
 *
 * On a wide window the three parts stand side by side as three columns on one grid (home.css,
 * "three columns"): there this section lays out nothing itself, and what opens (the pictures,
 * what the four said) opens under the columns. Each sentence is one short line (2026-12-02).
 *
 * How it got here: labels by kind made a reader work out what each piece was for; question
 * headings answered a function and set no narrative; a story of three plain statements with the
 * names set very large said it too directly; then the pictures and the quotations stood open
 * under the names, and the three parts ran to nearly two screens (three on a phone). The figures
 * (followers, members, learners) are not repeated here (2026-10-29).
 */
export default function Proof({ lang }: { lang: Lang }) {
  const t = HOME_COPY[lang].proof;
  const rootRef = useRef<HTMLElement>(null);
  const [scenesOpen, setScenesOpen] = useState(false);
  const [wordsOpen, setWordsOpen] = useState(false);
  // The pictures are fetched when someone goes for the link that opens them (pointing, focusing,
  // touching), so they are there by the time the fold has opened, and not fetched for anyone else.
  const [scenesWanted, setScenesWanted] = useState(false);
  // English needs a space where its two lines run on as one sentence.
  const spaced = lang === "en";

  // Opens or closes one of the two. On a phone the link sits under what it closes: closing would
  // pull the page up from under the finger and leave the reader further down the page, so there
  // it closes at once and the page is moved by as much, keeping the link where it was touched.
  const toggle = (
    event: MouseEvent<HTMLButtonElement>,
    part: "scenes" | "words",
    open: boolean,
    set: (open: boolean) => void
  ) => {
    const button = event.currentTarget;
    const root = rootRef.current;
    const named = document.getElementById(
      button.getAttribute("aria-controls") ?? ""
    );
    // Where the three parts stand as columns, the list of the four has no box of its own (what
    // they said stands on the band's grid): the first of what opens is measured in its place.
    const fold =
      named && !named.getClientRects().length
        ? named.querySelector(".fold")
        : named;
    if (!open) {
      // Which of the two is opened, for the owner (Vercel Analytics event "Home Fold").
      try {
        track("Home Fold", { part });
      } catch {}
    }
    const under =
      open &&
      root &&
      fold &&
      button.getBoundingClientRect().top > fold.getBoundingClientRect().top;
    if (!under) {
      set(!open);
      return;
    }
    const before = button.getBoundingClientRect().top;
    root.classList.add("at-once");
    flushSync(() => set(false));
    window.scrollBy({
      top: button.getBoundingClientRect().top - before,
      behavior: "instant",
    });
    requestAnimationFrame(() => root.classList.remove("at-once"));
  };
  const wantScenes = () => setScenesWanted(true);

  return (
    <section ref={rootRef} className="proof" aria-label={t.label}>
      <div className="wrap">
        <div className="beat invited">
          <h2 className="beat-line">
            <StoryLines lines={t.invited} spaced={spaced} />
          </h2>
          <Expand
            open={scenesOpen}
            controls="proof-scenes"
            more={t.scenesMore}
            less={t.less}
            onToggle={event => {
              wantScenes();
              toggle(event, "scenes", scenesOpen, setScenesOpen);
            }}
            onIntent={wantScenes}
          />
          {/* The names of this part, as one block: a column of its own on a wide window. */}
          <div className="rooms">
            <div className="roster">
              {t.orgRows.map((row, index) => (
                <p key={row[0][0]}>
                  {row.map(([name, script], at) => {
                    const mark = (
                      <span
                        key={name}
                        className={script === "zh" ? "o zh" : "o"}
                      >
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
            {/* Another kind of room: a conference he co-organizes. One line under the places; its
                name opens the event's own site. What it is and when are under the pictures. */}
            <p className="cohost">
              <span className="role">{t.cohost.label}</span>
              <a className="o" href={t.cohost.href} {...EXTERNAL}>
                {t.cohost.name}
              </a>
            </p>
          </div>
          <Fold id="proof-scenes" open={scenesOpen}>
            <Scenes lang={lang} wanted={scenesWanted} />
            {/* The ways to look for oneself, under the pictures. */}
            <p className="fold-links">
              <Link className="lz-link" href={withLanguage("/decks", lang)}>
                {t.orgsLink} <Arrow />
              </Link>
              <a className="lz-link" href={t.cohost.href} {...EXTERNAL}>
                {t.cohost.link} <Arrow />
              </a>
              <span className="note">
                {t.cohost.note.map(part => (
                  <span key={part}>{part}</span>
                ))}
              </span>
            </p>
          </Fold>
        </div>
        <div className="beat peers">
          <h2 className="beat-line">
            <StoryLines lines={t.peers} spaced={spaced} />
          </h2>
          <Expand
            open={wordsOpen}
            controls="proof-words"
            more={t.wordsMore}
            less={t.less}
            onToggle={event => toggle(event, "words", wordsOpen, setWordsOpen)}
          />
          <Peers lang={lang} id="proof-words" open={wordsOpen} />
        </div>
      </div>
    </section>
  );
}

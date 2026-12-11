import type { Lang } from "@/contexts/LanguageContext";
import { withLanguage } from "@/lib/language-url";
import { Link } from "wouter";
import {
  HOME_COPY,
  LINKS,
  SECTION,
  type AlsoGuest,
  type Guest,
} from "./content";
import { Arrow, Lines, Phrases } from "./parts";
import { ext } from "@/lib/outbound";

function GuestCard({ guest, lang }: { guest: Guest; lang: Lang }) {
  const body = (
    <>
      <img
        src={guest.image}
        alt=""
        width={300}
        height={300}
        loading="lazy"
        decoding="async"
      />
      <b>{guest.name}</b>
      {/* Break only after a middle dot or an enumeration comma, so a role never ends on one stranded character. */}
      <span>
        {guest.role.split(/(?<= · )|(?<=、)/).map((part, index) => (
          <span key={index} className="phrase">
            {part}
          </span>
        ))}
      </span>
    </>
  );
  return guest.slug ? (
    <Link className="guest" href={withLanguage(`/guests/${guest.slug}`, lang)}>
      {body}
    </Link>
  ) : (
    <a className="guest" {...ext(guest.href)}>
      {body}
    </a>
  );
}

// Each name opens the guest page, or the conversation when there is no page.
function AlsoName({ guest, lang }: { guest: AlsoGuest; lang: Lang }) {
  return guest.slug ? (
    <Link href={withLanguage(`/guests/${guest.slug}`, lang)}>{guest.name}</Link>
  ) : (
    <a {...ext(guest.href)}>{guest.name}</a>
  );
}

// The archived Engineering Careers and AI conversation is the link the
// guest list already used for Gergely (docs/reviews/conversations-2026-09-10.md).
const interview = {
  href: "https://www.youtube.com/watch?v=-WvvJBd3hDI",
  image: "/english-network/gergely-orosz.webp",
  title: "Yuzheng Sun with Gergely Orosz: Engineering Careers and AI",
  zh: "AI会怎样改变工程师的职业路径？",
  en: "How is AI changing careers in engineering?",
};

export default function Talks({ lang }: { lang: Lang }) {
  const t = HOME_COPY[lang].talks;
  return (
    <section className="sec talks" id={SECTION.talks}>
      <div className="wrap">
        <div className="head talks-head">
          <div>
            <div className="eyebrow">{t.eyebrow}</div>
            <h2>
              <Lines lines={t.title} />
            </h2>
            <p>
              <Phrases text={t.intro} />
            </p>
            <div className="more">
              <Link
                className="btn btn-green"
                href={withLanguage("/guests", lang)}
              >
                {t.all}
              </Link>
              <a className="btn btn-line" {...ext(LINKS.youtube)}>
                {t.subscribe}
              </a>
            </div>
          </div>
          <a
            className="talks-episode"
            title={interview.title}
            {...ext(interview.href)}
          >
            <div className="episode-photo">
              <img
                src={interview.image}
                alt=""
                width={1280}
                height={720}
                loading="lazy"
                decoding="async"
              />
              <span>{lang === "zh" ? "英文对谈" : "In English"}</span>
            </div>
            <h3>
              {interview[lang]}&nbsp;
              <Arrow />
            </h3>
            <span>
              Gergely Orosz ·{" "}
              {lang === "zh"
                ? "The Pragmatic Engineer创始人"
                : "Founder, The Pragmatic Engineer"}
            </span>
          </a>
        </div>

        <ul className="guests">
          {t.guests.map(guest => (
            <li key={guest.name}>
              <GuestCard guest={guest} lang={lang} />
            </li>
          ))}
        </ul>

        {/* Everyone else, as names: a still list (it drifted past in a strip until 2026-11-09). */}
        <div className="names" role="group" aria-label={t.alsoAria}>
          <span className="lab">{t.alsoLabel}</span>
          {t.also
            .filter(guest => guest.href !== interview.href)
            .map(guest => (
              <AlsoName key={guest.name} guest={guest} lang={lang} />
            ))}
        </div>
      </div>
    </section>
  );
}

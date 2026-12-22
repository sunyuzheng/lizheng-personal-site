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
        width={480}
        height={480}
        loading="lazy"
        decoding="async"
      />
      <b>{guest.name}</b>
      {guest.role.split(" · ").map(role => (
        <span key={role} className="guest-role">
          <Phrases text={role} />
        </span>
      ))}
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

// The featured conversation. It was recorded in Chinese, so the English page opens his English
// write-up of it instead of the video. The note says what came of it, investment first: he
// promises to name such ties wherever they apply (/collab).
const ORCA = {
  image: "/home/orca-interview.webp",
  zh: {
    href: "https://www.youtube.com/watch?v=LZlbXApG60E",
    label: "完整访谈",
    title: "400多个AI任务，|一个人怎么管得过来？",
    guest: "梁津晶 · Orca联合创始人兼CEO",
    note: "访谈之后，|我投资了Orca，|后来也帮他们做宣传、|办直播。",
  },
  en: {
    href: "https://yuzheng.substack.com/p/when-twenty-ai-agents-need-one-human",
    label: "Interview write-up",
    title: "When 400 AI agents need one human",
    guest: "Jinjing Liang · Co-founder and CEO, Orca",
    note: "After this interview I invested in Orca. I have since helped promote it and hosted a livestream with the team.",
  },
};

export default function Talks({ lang }: { lang: Lang }) {
  const t = HOME_COPY[lang].talks;
  const orca = ORCA[lang];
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
          <a className="talks-episode" {...ext(orca.href)}>
            <div className="episode-photo">
              <img
                src={ORCA.image}
                alt=""
                width={1280}
                height={624}
                loading="lazy"
                decoding="async"
              />
              <span className={lang === "zh" ? "is-video" : undefined}>
                {orca.label}
              </span>
            </div>
            <h3>
              <Phrases text={orca.title} />
              &nbsp;
              <Arrow />
            </h3>
            <span>{orca.guest}</span>
            <span>
              <Phrases text={orca.note} />
            </span>
          </a>
        </div>

        <ul className="guests" id={SECTION.guests}>
          {t.guests.map(guest => (
            <li key={guest.name}>
              <GuestCard guest={guest} lang={lang} />
            </li>
          ))}
        </ul>

        {/* Everyone else, as names: a still list (it drifted past in a strip until 2026-11-09). */}
        <div className="names" role="group" aria-label={t.alsoAria}>
          <span className="lab">{t.alsoLabel}</span>
          {t.also.map(guest => (
            <AlsoName key={guest.name} guest={guest} lang={lang} />
          ))}
        </div>
      </div>
    </section>
  );
}

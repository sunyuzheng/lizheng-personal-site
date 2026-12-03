import { endorsements } from "@/components/PeerEndorsements";
import type { Lang } from "@/contexts/LanguageContext";
import { withLanguage } from "@/lib/language-url";
import { Link } from "wouter";
import { Fold } from "./parts";

const COPY = {
  zh: { talk: (name: string) => `${name}的对话页` },
  en: { talk: (name: string) => `${name}'s conversations` },
} as const;

// Each of the four has also sat down with him for a long conversation; their name opens that page,
// so a reader can see who is speaking and how they know his work.
const GUEST_PAGE: Record<string, string> = {
  "liu-jia": "liu-jia",
  "wei-manfredi": "wei-manfredi",
  "vijaye-raji": "vijaye-raji",
  "dai-yusen": "dai-yusen",
};

/**
 * A quotation set as lines: in Chinese a line breaks only after punctuation or
 * a dash, never inside a word (as Phrases does). A phrase too long for a narrow
 * column may also break after the words listed in `soft` (typesetting hints
 * kept beside the quotation, whose own text stays untouched). The opening mark
 * hangs outside the first line, so every line starts on the same edge; the
 * closing mark stays with the last phrase, so it never falls on a line of its
 * own.
 */
export function Quotation({
  text,
  soft = [],
}: {
  text: string;
  soft?: readonly string[];
}) {
  const hinted = soft.reduce(
    (value, words) => value.replace(words, `${words}|`),
    text
  );
  const parts = hinted
    .split("——")
    .map((part, index, all) => (index < all.length - 1 ? `${part}——` : part))
    .flatMap(part => part.match(/[^，：；、？！。]+[，：；、？！。]*/g) ?? [part])
    .flatMap(part => part.split("|"))
    .filter(Boolean);
  return (
    <>
      {parts.map((part, index) => (
        <span key={index} className="phrase">
          {index === 0 && <span className="mark">“</span>}
          {index === parts.length - 1 && /[。，]$/.test(part) ? (
            <>
              {part.slice(0, -1)}
              {/* Safari sets a full stop a whole character wide, which leaves a gap before the
                  closing mark; the stylesheet closes it there. */}
              <span className="stop">{part.slice(-1)}</span>
            </>
          ) : (
            part
          )}
          {index === parts.length - 1 && "”"}
        </span>
      ))}
    </>
  );
}

/**
 * Third-party authority: people with standing vouching for specific work. The sentence above
 * them is about where each one sits (a professor, a corporate executive, a Silicon Valley
 * technology executive, an investor). At a glance each is a face, a name and a position, the
 * position in the face of the names on this part of the page; the name opens that person's
 * conversations with him. Their words open in place under each (`open`): what they were said
 * about (his teaching, the community, a book), as About does, then the words in full, at reading
 * size. (Until 2026-12-01 the words stood open, which made this part half a screen.)
 */
export default function Peers({
  lang,
  id,
  open,
}: {
  lang: Lang;
  id: string;
  open: boolean;
}) {
  const copy = COPY[lang];
  return (
    <ul id={id} className={open ? "peer-list open" : "peer-list"}>
      {endorsements.map(item => {
        const text = item[lang];
        return (
          <li key={item.id}>
            <figure>
              <figcaption>
                <img
                  src={item.avatar}
                  alt=""
                  width={52}
                  height={52}
                  loading="lazy"
                  decoding="async"
                />
                <span>
                  {/* A position in Latin letters is set as the Latin names beside it are. */}
                  <small
                    className={
                      /^[\x20-\x7e]+$/.test(text.shortRole) ? "lat" : undefined
                    }
                  >
                    {text.shortRole}
                  </small>
                  <Link
                    className="who"
                    href={withLanguage(`/guests/${GUEST_PAGE[item.id]}`, lang)}
                    aria-label={copy.talk(text.name)}
                  >
                    <b>{text.name}</b>
                  </Link>
                </span>
              </figcaption>
              <Fold open={open}>
                {/* Where the words open away from the face (a wide window: under the three
                    columns), each says again whose they are. */}
                <b className="by" aria-hidden="true">
                  {text.name}
                </b>
                <i className="about">{text.subject}</i>
                <blockquote>
                  <Quotation
                    text={text.quote}
                    soft={"soft" in text ? text.soft : undefined}
                  />
                </blockquote>
              </Fold>
            </figure>
          </li>
        );
      })}
    </ul>
  );
}

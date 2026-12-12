import type { Lang } from "@/contexts/LanguageContext";
import { ext } from "@/lib/outbound";
import { FOUNDING_BOOKS_URL } from "@shared/book-links";
import { ArrowUpRight } from "lucide-react";

// These are public section IDs on the member bookshelf. It handles Academy
// sign-in, membership checks and the choice of EPUB or PDF for each edition.
const books = [
  {
    title: "Feels Like Progress",
    cover: "feels-like-progress",
    editions: [{ id: "feels-like-progress", language: "en" }],
  },
  {
    title: "Growth Data Analytics Playbook",
    cover: "gdap",
    editions: [
      { id: "growth-data-analytics-playbook-zh", language: "zh" },
      { id: "growth-data-analytics-playbook", language: "en" },
    ],
  },
  {
    title: { zh: "真本事", en: "Real Stuff" },
    cover: "zhenbenshi",
    editions: [{ id: "zhenbenshi", language: "zh" }],
  },
] as const;

export default function MemberEditions({ lang }: { lang: Lang }) {
  const zh = lang === "zh";
  const labels = zh
    ? { zh: "中文版", en: "英文版" }
    : { zh: "Chinese", en: "English" };

  return (
    <section
      id="ebooks"
      className="folio-editions"
      aria-labelledby="ebooks-title"
    >
      <div className="folio-section">
        <h2 id="ebooks-title">{zh ? "会员电子书" : "Member ebooks"}</h2>
        <span aria-hidden="true" />
      </div>
      <div className="folio-editions-body">
        <p>
          {zh
            ? "Stay Superlinear 创始会员（Founding\u00a0Member）可用学院账号登录，在线阅读预览版或下载 EPUB\u00a0和\u00a0PDF。"
            : "Stay Superlinear Founding Members can sign in with their Academy account to read previews online or download them in EPUB\u00a0and\u00a0PDF."}
        </p>
        <ul>
          {books.map(book => {
            const title =
              typeof book.title === "string" ? book.title : book.title[lang];
            return (
              <li key={book.cover}>
                <img
                  src={`/home/books/${book.cover}.webp`}
                  alt=""
                  width={40}
                  height={60}
                  loading="lazy"
                />
                <span
                  className="edition-title"
                  lang={typeof book.title === "string" ? "en" : lang}
                >
                  {title}
                </span>
                <div className="edition-links">
                  {book.editions.map(({ id, language }) => (
                    <a
                      key={id}
                      {...ext(`${FOUNDING_BOOKS_URL}#${id}`)}
                      aria-label={`${title} · ${labels[language]} · EPUB / PDF`}
                    >
                      {labels[language]}
                      <ArrowUpRight size={16} aria-hidden />
                    </a>
                  ))}
                </div>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}

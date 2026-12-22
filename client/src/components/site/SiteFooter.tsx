import { useLanguage } from "@/contexts/LanguageContext";
import { withLanguage } from "@/lib/language-url";
import { Mail } from "lucide-react";
import { Link } from "wouter";
import { STATSIG_WRITING_PATH } from "@shared/writing-links";
import LizhengMark from "./LizhengMark";
import { CONTACT_EMAIL, SHOP_URL, SITE_COPY, SITE_PAGES } from "./site-content";
import { SocialIcon, socialLinks } from "./social";
import { ext } from "@/lib/outbound";

/**
 * A Chinese line breaks after its punctuation, never inside a phrase: each phrase is a unit.
 * (`word-break: keep-all` did this in Chrome only. Safari will not break after 「，」 under it,
 * so on an iPhone the second line ran off the right edge and its last words were cut.)
 */
function phrases(line: string) {
  const parts = line.match(/[^，。、；：？！]+[，。、；：？！]*/gu) ?? [line];
  if (parts.length < 2) return line;
  return parts.map((part, index) => (
    <span key={index} className="phrase">
      {part}
    </span>
  ));
}

/**
 * Two balanced rows: who Yuzheng is on the left and where to follow him on
 * the right; then the site's pages on the left and the copyright on the right.
 */
export default function SiteFooter() {
  const { lang } = useLanguage();
  const copy = SITE_COPY[lang];

  return (
    <footer className={`lz-footer${lang === "en" ? " l-en" : ""}`}>
      <div className="inner">
        <div className="top">
          <div className="who">
            <LizhengMark />
            <div>
              <b>{copy.footerName}</b>
              <p>
                {lang === "zh" ? phrases(copy.footerBio[0]) : copy.footerBio[0]}
                <br />
                {lang === "zh" ? phrases(copy.footerBio[1]) : copy.footerBio[1]}
              </p>
            </div>
          </div>
          <div className="follow">
            <h2>{copy.footerFollow}</h2>
            <ul className="icons">
              {socialLinks(lang).map(link => (
                <li key={link.id}>
                  <a
                    {...ext(link.href)}
                    data-id={link.id}
                    aria-label={link.label[lang]}
                    title={link.label[lang]}
                  >
                    <SocialIcon id={link.id} />
                  </a>
                </li>
              ))}
            </ul>
            <a className="mail" href={`mailto:${CONTACT_EMAIL}`}>
              <Mail aria-hidden="true" />
              {CONTACT_EMAIL}
            </a>
          </div>
        </div>
        <div className="base">
          <nav aria-label={copy.footerMore}>
            <ul>
              {SITE_PAGES.map(item => (
                <li key={item.page}>
                  <Link href={withLanguage(item.href, lang)}>{item[lang]}</Link>
                </li>
              ))}
              {/* Static pages outside the React app, so plain links. The reading pages have this
                  one way in from the homepage: the rows that led to them inside the chapters
                  were taken out on 2026-12-21. */}
              {lang === "zh" && (
                <>
                  <li>
                    <a href="/topics">按问题阅读</a>
                  </li>
                  <li>
                    <a href={STATSIG_WRITING_PATH}>Statsig文章</a>
                  </li>
                </>
              )}
              <li>
                <a {...ext(SHOP_URL)}>
                  {copy.shop}
                </a>
              </li>
            </ul>
          </nav>
          <span className="rights">
            © <span suppressHydrationWarning>{new Date().getFullYear()}</span>{" "}
            {copy.rights}
          </span>
        </div>
      </div>
    </footer>
  );
}

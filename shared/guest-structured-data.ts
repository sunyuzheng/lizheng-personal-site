// Only guest pages need the pinned catalogue. Keep this dependency out of
// the homepage entry point and the smaller public pages.
import { SITE_URL, PERSON_ID, WEBSITE_ID } from "./structured-data.ts";
import { guestIntro, guestLatestDate, type GuestProfile } from "./guest-data.ts";
import { guestIndex } from "./library/guests.generated.ts";
import { context, readings, guestPageModified } from "./guest-reading.ts";
import { liang, ycProfile } from "./orca.ts";
import { hasEnglishEdition } from "./english-guests.ts";
import { interviews } from "./guest-interviews.ts";
import { alternateNames } from "./guest-discovery.ts";
import { guestSchemaType } from "./guest-identity.ts";
import { getGuestEnglishInsights } from "./guest-insights.ts";

// A page that is not the homepage names the site and its author by their @id and a name, without
// repeating the homepage's full nodes.
const WEBSITE_REF = { "@type": "WebSite", "@id": WEBSITE_ID, url: `${SITE_URL}/`, name: "立正 · Yuzheng Sun" };
const AUTHOR_REF = { "@type": "Person", "@id": PERSON_ID, name: "Yuzheng Sun", alternateName: "课代表立正" };

/**
 * A guest as the page states them: the name, and the about line shown under it as a description.
 * Never jobTitle or worksFor: the catalog's line says how the programmes introduced a guest, and the
 * site does not claim it as a current job.
 */
function guestEntity(guest: GuestProfile) {
  const about = guestIntro(guest);
  const sameAs = [guest.linkedin_url, guest.slug === liang ? ycProfile : interviews[guest.slug]?.profile[1]].filter(Boolean);
  return {
    "@type": guestSchemaType(guest),
    name: guest.guest_name,
    ...alternateNames(guest),
    ...(about ? { description: about } : {}),
    ...(sameAs.length ? { sameAs } : {}),
  };
}

export function buildGuestsListStructuredData(
  guests: GuestProfile[],
  description: string
) {
  const latest = guests.reduce((day, guest) => (guestLatestDate(guest) > day ? guestLatestDate(guest) : day), "");
  return {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: "嘉宾与对谈 · 课代表立正",
    description,
    url: `${SITE_URL}/guests`,
    isPartOf: WEBSITE_REF,
    about: AUTHOR_REF,
    ...(latest ? { dateModified: latest } : {}),
    mainEntity: {
      "@type": "ItemList",
      numberOfItems: guests.length,
      itemListElement: guests.map((guest, index) => ({
        "@type": "ListItem",
        position: index + 1,
        item: {
          "@type": guestSchemaType(guest),
          name: guest.guest_name,
          ...alternateNames(guest),
          url: guest.share_url,
        },
      })),
    },
  };
}

export function buildGuestStructuredData(
  guest: GuestProfile,
  description: string,
  en = false
) {
  const latest = guestPageModified(guest);
  return {
    "@context": "https://schema.org",
    "@type": guestSchemaType(guest) === "Person" ? "ProfilePage" : "CollectionPage",
    name: en ? `${guest.guest_en_name} · Yuzheng Sun` : `${guest.guest_name} · 课代表立正`,
    ...(hasEnglishEdition(guest.slug) ? {inLanguage: en ? "en" : "zh-CN"} : {}),
    description,
    url: guest.share_url,
    isPartOf: WEBSITE_REF,
    // The same programme or editorial update as in the sitemap.
    ...(latest ? { dateModified: latest } : {}),
    mainEntity: en ? { ...guestEntity(guest), name: guest.guest_en_name, ...(guest.slug === liang ? { alternateName: "梁津晶" } : {}) } : guestEntity(guest),
    ...(guestIndex[guest.slug]?.refs.length ? {
      relatedLink: guestIndex[guest.slug].refs.map(r=>SITE_URL+r.q)
    } : {}),
    ...(readings[guest.slug] ? {
      citation: readings[guest.slug].map(p=>({
        "@type":"CreativeWork", author:AUTHOR_REF,
        url:context+"corpus/conversation-excerpts/"+p.file+"-yuzheng.md",
        description:p.text,
      }))
    } : {}),
    hasPart: [
      ...(guest.community_resources || []).map(resource => ({
        "@type": "CreativeWork",
        name: resource.title,
        description: resource.summary,
        url: resource.url,
        inLanguage: "zh",
      })),
      // A programme stays a CreativeWork: the video plays on its own page, not on this one.
      ...guest.episodes.map(episode => ({
        "@type": "CreativeWork",
        name: episode.title,
        url: episode.url,
        image: new URL(episode.thumbnailUrl, SITE_URL).href,
        ...(episode.publishedAt ? { datePublished: episode.publishedAt } : {}),
        ...(episode.notes?.summary[0] ? { description: episode.notes.summary[0] } : {}),
        creator: AUTHOR_REF,
      })),
      ...getGuestEnglishInsights(guest.slug).map(article => ({
        "@type": "Article",
        headline: article.title,
        description: article.summary,
        url: article.url,
        inLanguage: "en",
        about: {
          "@type": guestSchemaType(guest),
          name: guest.guest_en_name || guest.guest_name,
        },
        isPartOf: {
          "@type": "Periodical",
          name: "Superlinear Academy",
          url: "https://yuzheng.substack.com/",
        },
      })),
    ],
  };
}

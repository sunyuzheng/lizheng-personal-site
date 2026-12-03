import { WHITE_LYU_AMAZON_URL } from "./book-links";
import {
  FLP_AMAZON_URL,
  FLP_BOOK_URL,
  GROWTH_BOOK_AMAZON_URL,
  GROWTH_BOOK_ZH_PATH,
} from "./book-links";
import { growthBookAuthorIdentities } from "./book-authors";
import {
  ABOUT_PAGE_META,
  BOOKS_PAGE_META,
  DECKS_PAGE_META,
  GUEST_INVITATION_PAGE_META,
  HOME_PAGE_META,
  PODCAST_PAGE_META,
  type SiteLang,
} from "./page-meta.ts";
// The homepage's own list of featured essays: its structured data names the same ones.
import { HOME_COPY } from "../client/src/components/home/content.ts";
import { ENTERPRISE_TRAINING_PAGE_META } from "./collab-meta.ts";
import { guestIntro, guestLatestDate, type GuestProfile } from "./guest-data.ts";
import { guestSchemaType } from "./guest-identity.ts";
import { getGuestEnglishInsights } from "./guest-insights.ts";
import { DECK_LIBRARY, deckForLanguage, localized } from "./deck-index.ts";

export const SITE_URL = "https://www.lizheng.ai";
export const PERSON_ID = `${SITE_URL}/#person`;
export const WEBSITE_ID = `${SITE_URL}/#website`;
export const SUPERLINEAR_ID = "https://www.superlinear.academy/#organization";
export const PODCAST_URL = "https://podcast.lizheng.ai";

const PERSON_DESCRIPTION = {
  en: "Yuzheng Sun (孙煜征, 立正, 课代表立正) has a PhD in Economics from Cornell and is the Seattle-based founder of Superlinear Academy. He studies what's worth building and how judgment becomes work people keep choosing.",
  zh: "立正，本名孙煜征，亦以课代表立正为人所知；康奈尔大学经济学博士，超线性学院（Superlinear Academy）创始人，现居西雅图。他研究什么值得做，以及怎样把判断和本事做成人们真正会用的东西。",
} satisfies Record<SiteLang, string>;

function personNode(lang: SiteLang) {
  return {
    "@type": "Person",
    "@id": PERSON_ID,
    name: "Yuzheng Sun",
    alternateName: ["孙煜征", "立正", "课代表立正"],
    url: `${SITE_URL}/`,
    image: `${SITE_URL}/yuzheng-sun-headshot.jpg`,
    description: PERSON_DESCRIPTION[lang],
    slogan: lang === "en" ? "MAKE WHAT LASTS." : "学点真本事，做点真东西。",
    jobTitle: "Founder of Superlinear Academy; educator and author",
    hasCredential: {
      "@type": "EducationalOccupationalCredential",
      credentialCategory: "PhD in Economics",
      recognizedBy: {
        "@type": "CollegeOrUniversity",
        name: "Cornell University",
        url: "https://www.cornell.edu/",
      },
    },
    alumniOf: {
      "@type": "CollegeOrUniversity",
      name: "Cornell University",
      url: "https://www.cornell.edu/",
    },
    homeLocation: {
      "@type": "City",
      name: "Seattle",
    },
    worksFor: { "@id": SUPERLINEAR_ID },
    knowsAbout: [
      "AI education",
      "AI-native work",
      "knowledge work and organizational design",
      "human judgment in AI-assisted building",
      "organizational decision-making",
      "product experimentation",
      "brand strategy and taste",
      "data science",
      "growth analytics",
    ],
    sameAs: [
      "https://github.com/sunyuzheng",
      "https://www.linkedin.com/in/yuzhengsun/",
      "https://www.youtube.com/@kedaibiao",
      "https://space.bilibili.com/491306902",
      "https://www.xiaohongshu.com/user/profile/62a402140000000019029369",
      "https://substack.com/@yuzheng",
    ],
  };
}

function organizationNodes(lang: SiteLang) {
  return [
    {
      "@type": "EducationalOrganization",
      "@id": SUPERLINEAR_ID,
      name: "Superlinear Academy",
      alternateName: ["超线性学院", "Superlinear"],
      url: "https://www.superlinear.academy/",
      slogan: lang === "en" ? "MAKE WHAT LASTS." : "做点真东西。",
      founder: { "@id": PERSON_ID },
    },
    {
      "@type": "Course",
      "@id": "https://ai-builders.com/#course",
      name: "AI Builders",
      url: "https://ai-builders.com/",
      description:
        "A long-term AI learning system co-taught by Yuzheng Sun and Yage that translates understanding across models, engineering, products, and organizations into capabilities learners can practice, correct, and transfer to their own problems.",
      creator: { "@id": PERSON_ID },
      provider: { "@id": SUPERLINEAR_ID },
      inLanguage: ["en", "zh-CN"],
    },
    {
      "@type": "Organization",
      "@id": "https://stay.superlinear.academy/#organization",
      name: "Stay Superlinear",
      url: "https://stay.superlinear.academy/",
      description:
        "A paid year-round content and practitioner membership with deep analysis, guest masterclasses, Q&A, courses, Skills, recordings, discussion, and a searchable archive. Yage contributes as a co-founder and technical authority.",
    },
  ];
}

function websiteNode() {
  return {
    "@type": "WebSite",
    "@id": WEBSITE_ID,
    url: `${SITE_URL}/`,
    name: "立正 · Yuzheng Sun",
    alternateName: ["孙煜征", "课代表立正", "Yuzheng Sun", "lizheng.ai"],
    inLanguage: ["en-US", "zh-CN"],
    publisher: { "@id": PERSON_ID },
  };
}

function breadcrumbNode(pageUrl: string, pageName: string, homeName: string) {
  return {
    "@type": "BreadcrumbList",
    itemListElement: [
      {
        "@type": "ListItem",
        position: 1,
        name: homeName,
        item: `${SITE_URL}/`,
      },
      {
        "@type": "ListItem",
        position: 2,
        name: pageName,
        item: pageUrl,
      },
    ],
  };
}

// The essays the homepage features (代表文章), as Article nodes. They are read from the homepage's
// own list: the two that used to be typed here stayed two while the page went on to show eight.
function featuredEssayNodes(lang: SiteLang) {
  const chinese = new Set(HOME_COPY.zh.writing.essays.map(essay => essay.href));
  return HOME_COPY[lang].writing.essays.map(essay => ({
    "@type": "Article",
    "@id": `${essay.href}#article`,
    // The homepage marks where a title breaks with "|".
    headline: essay.title.replaceAll("|", ""),
    url: essay.href,
    // "2026.11" on the page; a year and a month is a valid ISO 8601 date.
    datePublished: essay.date.replace(".", "-"),
    // The English homepage lists one essay that exists only in Chinese.
    inLanguage: chinese.has(essay.href) ? "zh-CN" : "en",
    author: { "@id": PERSON_ID },
    description: essay.line,
  }));
}

// The work the homepage shows, tied to the same person node: his three books, the featured
// essays, and the open corpus.
function homeWorkNodes(lang: SiteLang) {
  return [
    flpBookNode(),
    growthBookNode(),
    zhenbenshiBookNode(),
    ...featuredEssayNodes(lang),
    {
      "@type": "Dataset",
      "@id": "https://github.com/sunyuzheng/lizheng-open-context#dataset",
      name: "立正 · Open Context",
      url: "https://github.com/sunyuzheng/lizheng-open-context",
      description:
        "Source-grounded public context for Yuzheng Sun (立正): Superlinear Academy posts, video transcripts with AI English translations, and book frameworks, each with its source and date, for search, citation, and building Skills or Agents.",
      creator: { "@id": PERSON_ID },
      inLanguage: ["zh-CN", "en"],
    },
  ];
}

export function buildHomeStructuredData(lang: SiteLang, canonical: string) {
  return {
    "@context": "https://schema.org",
    "@graph": [
      websiteNode(),
      {
        "@type": "WebPage",
        "@id": `${canonical}#webpage`,
        url: canonical,
        name:
          lang === "en"
            ? "Yuzheng Sun (立正 / 课代表立正) — MAKE WHAT LASTS"
            : "立正（孙煜征，课代表立正）｜学点真本事，做点真东西",
        isPartOf: { "@id": WEBSITE_ID },
        about: { "@id": PERSON_ID },
        mainEntity: { "@id": PERSON_ID },
        inLanguage: lang === "en" ? "en-US" : "zh-CN",
        dateModified: HOME_PAGE_META[lang].lastModified,
      },
      personNode(lang),
      ...organizationNodes(lang),
      ...homeWorkNodes(lang),
    ],
  };
}

/**
 * ask.lizheng.ai's own page: the question box. The page itself is drawn by its script, so the
 * build writes this into the head (scripts/prerender-discovery.ts). `corpus` is the sentence that
 * says how much it answers from (shared/ask-corpus.ts).
 */
export function buildAskHomeStructuredData(options: {
  name: string;
  description: string;
  corpus: string;
}) {
  const canonical = "https://ask.lizheng.ai/";
  const appId = `${canonical}#app`;
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebPage",
        "@id": `${canonical}#webpage`,
        url: canonical,
        name: options.name,
        description: options.description,
        isPartOf: { "@id": WEBSITE_ID },
        about: { "@id": PERSON_ID },
        mainEntity: { "@id": appId },
        inLanguage: "zh-CN",
      },
      {
        "@type": "WebApplication",
        "@id": appId,
        name: options.name,
        alternateName: "Ask Lizheng",
        url: canonical,
        applicationCategory: "ReferenceApplication",
        browserRequirements: "Requires JavaScript",
        description: `AI从立正${options.corpus}里找材料、写回答，每段标明出处。回答由AI写成，不是立正本人写的。`,
        creator: { "@id": PERSON_ID },
        inLanguage: "zh-CN",
      },
      websiteNode(),
      personNode("zh"),
    ],
  };
}

/**
 * city.lizheng.ai: Superlinear Academy's members drawn as a skyline. Title, description and
 * address are the page's own, read from its built head (scripts/prerender-discovery.ts).
 */
export function buildCityStructuredData(options: {
  lang: SiteLang;
  canonical: string;
  name: string;
  description: string;
  image?: string;
}) {
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebPage",
        "@id": `${options.canonical}#webpage`,
        url: options.canonical,
        name: options.name,
        description: options.description,
        isPartOf: { "@id": WEBSITE_ID },
        about: { "@id": SUPERLINEAR_ID },
        author: { "@id": PERSON_ID },
        inLanguage: options.lang === "en" ? "en-US" : "zh-CN",
        ...(options.image
          ? { primaryImageOfPage: { "@type": "ImageObject", url: options.image } }
          : {}),
      },
      organizationNodes(options.lang)[0],
      websiteNode(),
      personNode(options.lang),
    ],
  };
}

export function buildPodcastStructuredData() {
  const podcastId = `${PODCAST_URL}/#podcast`;
  const cover = "https://podcast.lizheng.ai/podcast/avatar.png";

  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "PodcastSeries",
        "@id": podcastId,
        name: "课代表立正",
        url: `${PODCAST_URL}/`,
        description:
          "课代表立正（孙煜征）的中文播客，讲AI到底怎么用、钱到底怎么赚。他去找硅谷和国内一线的研究者、创业者、投资人长谈，聊他们看见了什么、为什么敢下注、现实又怎样改写了答案。嘉宾有Databricks联合创始人Reynold Xin、Cursor设计负责人Ryo Lu、前Meta FAIR研究总监田渊栋、清华教授刘嘉、真格基金戴雨森、硅谷徐老师、樊登。",
        image: cover,
        webFeed: "https://feeds.transistor.fm/kedaibiao",
        author: { "@id": PERSON_ID },
        inLanguage: "zh-CN",
        sameAs: [
          "https://podcasts.apple.com/us/podcast/%E8%AF%BE%E4%BB%A3%E8%A1%A8%E7%AB%8B%E6%AD%A3/id1859339631",
          "https://open.spotify.com/show/4YoFrN0YArKCIqZq46yHr3",
          "https://www.xiaoyuzhoufm.com/podcast/6934fbe84ef12f9fe94eed5f",
          "https://www.youtube.com/@kedaibiao",
        ],
      },
      {
        "@type": "CollectionPage",
        "@id": `${PODCAST_URL}/#webpage`,
        url: `${PODCAST_URL}/`,
        name: "课代表立正Podcast",
        description:
          "课代表立正（孙煜征）的中文播客：AI到底怎么用，钱到底怎么赚？他替你去问硅谷和国内一线的研究者、创业者、投资人。嘉宾有Databricks联合创始人Reynold Xin、Cursor设计负责人Ryo Lu、前Meta FAIR研究总监田渊栋、清华教授刘嘉等。",
        mainEntity: { "@id": podcastId },
        about: { "@id": PERSON_ID },
        inLanguage: "zh-CN",
        dateModified: PODCAST_PAGE_META.lastModified,
      },
      personNode("zh"),
    ],
  };
}

export function buildPodcastGuestInvitationStructuredData() {
  const canonical = "https://speaker.lizheng.ai/";
  const podcastId = `${PODCAST_URL}/#podcast`;

  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebPage",
        "@id": `${canonical}#webpage`,
        url: canonical,
        name: "和课代表立正把一个重要的问题谈透",
        description:
          "课代表立正的定向嘉宾邀请：提前读你的作品与公开表达，录制时让你的答案决定下一问。",
        isPartOf: { "@id": podcastId },
        about: { "@id": PERSON_ID },
        author: { "@id": PERSON_ID },
        inLanguage: "zh-CN",
        dateModified: GUEST_INVITATION_PAGE_META.lastModified,
      },
      {
        "@type": "PodcastSeries",
        "@id": podcastId,
        name: "课代表立正",
        url: `${PODCAST_URL}/`,
        webFeed: "https://feeds.transistor.fm/kedaibiao",
        author: { "@id": PERSON_ID },
        inLanguage: "zh-CN",
      },
      personNode("zh"),
    ],
  };
}

export function buildAboutStructuredData(lang: SiteLang, canonical: string) {
  const name =
    lang === "en" ? "Profile of Yuzheng Sun" : "课代表立正（孙煜征）人物简介";

  return {
    "@context": "https://schema.org",
    "@graph": [
      websiteNode(),
      {
        "@type": "ProfilePage",
        "@id": `${canonical}#profile`,
        url: canonical,
        name,
        description: PERSON_DESCRIPTION[lang],
        isPartOf: { "@id": WEBSITE_ID },
        mainEntity: { "@id": PERSON_ID },
        inLanguage: lang === "en" ? "en-US" : "zh-CN",
        dateModified: ABOUT_PAGE_META[lang].lastModified,
      },
      personNode(lang),
      ...organizationNodes(lang),
      breadcrumbNode(
        canonical,
        name,
        lang === "en" ? "Yuzheng Sun" : "课代表立正"
      ),
    ],
  };
}

function growthBookNode() {
  return {
    "@type": "Book",
    "@id": `${SITE_URL}/books#growth-data-analytics-playbook`,
    name: "Growth Data Analytics Playbook",
    url: `${SITE_URL}/books#growth-data-analytics-playbook`,
    image: `${SITE_URL}/book/growth-data-analytics-playbook.jpg`,
    isbn: "9781544549828",
    datePublished: "2025-11-18",
    bookFormat: "https://schema.org/Paperback",
    inLanguage: "en",
    author: growthBookAuthorIdentities(),
    publisher: { "@type": "Organization", name: "Statsig" },
    sameAs: GROWTH_BOOK_AMAZON_URL,
    workTranslation: {
      "@type": "Book",
      "@id": `${SITE_URL}${GROWTH_BOOK_ZH_PATH}#book`,
      name: "Growth Data Analytics Playbook 中文版",
      url: `${SITE_URL}${GROWTH_BOOK_ZH_PATH}`,
      inLanguage: "zh-CN",
      bookFormat: "https://schema.org/EBook",
      isAccessibleForFree: true,
    },
  };
}

// Feels Like Progress has its own site; this node shares that page's @id, so search engines can join them.
function flpBookNode() {
  return {
    "@type": "Book",
    "@id": `${FLP_BOOK_URL}#book`,
    name: "Feels Like Progress",
    alternativeHeadline:
      "Fake Work, Fake Learning, and What Will Last When AI Can Blow It All Up",
    url: FLP_BOOK_URL,
    image: `${FLP_BOOK_URL}img/cover.jpg`,
    isbn: "9798982282002",
    datePublished: "2026-10-18",
    bookFormat: "https://schema.org/Paperback",
    inLanguage: "en",
    author: { "@id": PERSON_ID },
    publisher: { "@type": "Organization", name: "Superlinear Press" },
    sameAs: FLP_AMAZON_URL,
  };
}

function zhenbenshiBookNode() {
  return {
    "@type": "Book",
    "@id": `${SITE_URL}/zbs#book`,
    name: "真本事：从会工作到会赚钱",
    alternateName: "Real Stuff: From Working Well to Earning Well",
    url: `${SITE_URL}/zbs`,
    image: `${SITE_URL}/book/cover-front.png`,
    isbn: "9787115690500",
    datePublished: "2026-04-01",
    bookFormat: "https://schema.org/Paperback",
    inLanguage: "zh-CN",
    author: { "@id": PERSON_ID },
    publisher: {
      "@type": "Organization",
      name: "人民邮电出版社",
    },
    sameAs:
      "https://weread.qq.com/book-detail?type=1&senderVid=4500358&v=33c32d30813abb4d6g0122ff",
  };
}

export function buildBooksStructuredData(lang: SiteLang, canonical: string) {
  const name = lang === "en" ? "Books and publishing" : "书与出版";
  const lyuBook = {
    "@type": "Book",
    "@id": `${SITE_URL}/books#white-lyu`,
    name: "Content Creation from Zero to One",
    author: { "@type": "Person", name: "White Lyu", alternateName: "吕白" },
    publisher: { "@type": "Organization", name: "Superlinear Press" },
    isbn: "9798982282026",
    inLanguage: "en",
    url: WHITE_LYU_AMAZON_URL,
    image: `${SITE_URL}/home/books/white-lyu-cover.webp`,
  };
  const flpBook = flpBookNode();
  const growthBook = growthBookNode();
  const zhenbenshiBook = zhenbenshiBookNode();

  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "CollectionPage",
        "@id": `${canonical}#webpage`,
        url: canonical,
        name,
        isPartOf: { "@id": WEBSITE_ID },
        about: { "@id": PERSON_ID },
        inLanguage: lang === "en" ? "en-US" : "zh-CN",
        dateModified: BOOKS_PAGE_META[lang].lastModified,
        mainEntity: {
          "@type": "ItemList",
          numberOfItems: 4,
          itemListElement: [
            {
              "@type": "ListItem",
              position: 1,
              item: { "@id": flpBook["@id"] },
            },
            {
              "@type": "ListItem",
              position: 2,
              item: { "@id": growthBook["@id"] },
            },
            {
              "@type": "ListItem",
              position: 3,
              item: { "@id": zhenbenshiBook["@id"] },
            },
            { "@type": "ListItem", position: 4, item: { "@id": lyuBook["@id"] } },
          ],
        },
      },
      websiteNode(),
      personNode(lang),
      flpBook,
      growthBook,
      zhenbenshiBook,
      lyuBook,
      breadcrumbNode(
        canonical,
        name,
        lang === "en" ? "Yuzheng Sun" : "课代表立正"
      ),
    ],
  };
}

export function buildZhenbenshiStructuredData() {
  return {
    "@context": "https://schema.org",
    "@graph": [
      zhenbenshiBookNode(),
      personNode("zh"),
      websiteNode(),
      breadcrumbNode(
        `${SITE_URL}/zbs`,
        "真本事：从会工作到会赚钱",
        "课代表立正"
      ),
    ],
  };
}

export function buildPersonWebPageStructuredData(options: {
  canonical: string;
  name: string;
  description: string;
  lang: SiteLang;
  lastModified?: string;
}) {
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebPage",
        "@id": `${options.canonical}#webpage`,
        url: options.canonical,
        name: options.name,
        description: options.description,
        isPartOf: { "@id": WEBSITE_ID },
        about: { "@id": PERSON_ID },
        author: { "@id": PERSON_ID },
        inLanguage: options.lang === "en" ? "en-US" : "zh-CN",
        ...(options.lastModified ? { dateModified: options.lastModified } : {}),
      },
      websiteNode(),
      personNode(options.lang),
      breadcrumbNode(
        options.canonical,
        options.name,
        options.lang === "en" ? "Yuzheng Sun" : "课代表立正"
      ),
    ],
  };
}

export function buildEnterpriseTrainingStructuredData(lang: SiteLang) {
  const meta = ENTERPRISE_TRAINING_PAGE_META[lang];
  const serviceId = `${meta.canonical}#service`;
  const offerCatalogId = `${meta.canonical}#offers`;
  const pageName =
    lang === "en"
      ? "Enterprise AI training and custom programs"
      : "企业AI培训与定制项目";
  const courseReviews = [
    {
      name: "Shuyang",
      jobTitle: "Member of Technical Staff",
      company: "OpenAI",
      body: "There are many courses teaching you specific tricks but this course helps you build the right mindset and empower you to teach yourself more effectively.",
    },
    {
      name: "EZ",
      jobTitle: "Engineer",
      company: "Anthropic",
      body: "There can be different new tools coming, but principles remain!",
    },
    {
      name: "Chairy",
      jobTitle: "UX Manager",
      company: "Google",
      body: "The content and instruction are both outstanding and very engaging.",
    },
  ];

  const offer = (
    name: string,
    price: string,
    description: string,
    url = meta.canonical
  ) => ({
    "@type": "Offer",
    name,
    price,
    priceCurrency: "USD",
    description,
    url,
    availability: "https://schema.org/InStock",
  });

  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebPage",
        "@id": `${meta.canonical}#webpage`,
        url: meta.canonical,
        name: pageName,
        description: meta.description,
        isPartOf: { "@id": WEBSITE_ID },
        about: { "@id": serviceId },
        mainEntity: { "@id": serviceId },
        inLanguage: lang === "en" ? "en-US" : "zh-CN",
        dateModified: meta.lastModified,
      },
      {
        "@type": "Service",
        "@id": serviceId,
        name: pageName,
        description: meta.description,
        provider: { "@id": SUPERLINEAR_ID },
        serviceType: [
          "Enterprise AI training",
          "AI capability development",
          "Custom enterprise learning program",
        ],
        hasOfferCatalog: { "@id": offerCatalogId },
      },
      {
        "@type": "OfferCatalog",
        "@id": offerCatalogId,
        name:
          lang === "en" ? "Enterprise training options" : "企业培训合作方式",
        itemListElement: [
          offer(
            lang === "en"
              ? "Organization advisory session or internal conversation"
              : "团队问题梳理会或内部交流",
            "2000",
            lang === "en"
              ? "A focused organization session, starting at $2,000."
              : "面向机构的一次聚焦咨询或内部交流，$2,000起。"
          ),
          offer(
            lang === "en"
              ? "AI Builders team enrollment"
              : "AI Builders团队购课",
            "1999",
            lang === "en"
              ? "Base price per learner before published team discounts."
              : "团队折扣前的单人基础价格。",
            "https://maven.com/superlinear/aibuilders"
          ),
          offer(
            lang === "en"
              ? "Dedicated AI Builders cohort"
              : "AI Builders企业专属班",
            "44977.50",
            lang === "en"
              ? "A dedicated cohort for at least 30 learners, before optional customization."
              : "30人起的企业专属班，不含可选定制费用。"
          ),
          offer(
            lang === "en"
              ? "Course customization"
              : "基于AI Builders的课程定制",
            "20000",
            lang === "en"
              ? "Customization added to course tuition, starting at $20,000."
              : "在课程学费之外增加的企业定制，$20,000起。"
          ),
          offer(
            lang === "en"
              ? "Fully custom enterprise AI program"
              : "完整定制企业AI项目",
            "100000",
            lang === "en"
              ? "End-to-end diagnosis, design, curriculum, delivery, and reusable team assets, starting at $100,000."
              : "从诊断、设计、课程到交付与团队资产的完整定制项目，$100,000起。"
          ),
        ],
      },
      {
        "@type": "Course",
        "@id": "https://ai-builders.com/#course",
        name: "AI Builders 2027: Build Useful Things with AI",
        url: "https://maven.com/superlinear/aibuilders",
        description:
          lang === "en"
            ? "An instructor-led, project-based course for choosing useful AI problems, building complete systems, and making the results reliable."
            : "一门以项目为核心的讲师带领课程，帮助学员选择值得做的AI问题、搭建完整系统，并把结果做得可靠。",
        provider: { "@id": SUPERLINEAR_ID },
        aggregateRating: {
          "@type": "AggregateRating",
          ratingValue: "5.0",
          bestRating: "5",
          ratingCount: 84,
          reviewCount: 56,
        },
        review: courseReviews.map(review => ({
          "@type": "Review",
          url: "https://maven.com/superlinear/aibuilders#reviews",
          reviewBody: review.body,
          reviewRating: {
            "@type": "Rating",
            ratingValue: "5",
            bestRating: "5",
          },
          author: {
            "@type": "Person",
            name: review.name,
            jobTitle: review.jobTitle,
            worksFor: {
              "@type": "Organization",
              name: review.company,
            },
          },
        })),
      },
      websiteNode(),
      personNode(lang),
      ...organizationNodes(lang),
      breadcrumbNode(
        meta.canonical,
        pageName,
        lang === "en" ? "Yuzheng Sun" : "课代表立正"
      ),
    ],
  };
}

export function buildDeckLibraryStructuredData(lang: SiteLang) {
  const canonical = DECKS_PAGE_META[lang].canonical;
  const { title: name, description } = DECKS_PAGE_META[lang];

  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "CollectionPage",
        "@id": `${canonical}#webpage`,
        url: canonical,
        name,
        description,
        about: { "@id": PERSON_ID },
        author: { "@id": PERSON_ID },
        inLanguage: lang === "en" ? "en-US" : "zh-CN",
        dateModified: DECKS_PAGE_META[lang].lastModified,
        mainEntity: { "@id": `${canonical}#decks` },
      },
      {
        "@type": "ItemList",
        "@id": `${canonical}#decks`,
        name,
        numberOfItems: DECK_LIBRARY.length,
        itemListElement: DECK_LIBRARY.map(deck =>
          deckForLanguage(deck, lang)
        ).map((deck, index) => ({
          "@type": "ListItem",
          position: index + 1,
          item: {
            "@type": "CreativeWork",
            name: deck.title,
            ...(deck.page
              ? { url: `${SITE_URL}${deck.page}` }
              : deck.href
                ? { url: deck.href }
                : {}),
            datePublished: deck.date,
            inLanguage: deck.language === "en" ? "en" : "zh-CN",
            description: localized(deck.takeaway, lang),
            creator: { "@id": PERSON_ID },
          },
        })),
      },
      websiteNode(),
      personNode(lang),
      breadcrumbNode(
        canonical,
        name,
        lang === "en" ? "Yuzheng Sun" : "课代表立正"
      ),
    ],
  };
}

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
  return {
    "@type": guestSchemaType(guest),
    name: guest.guest_name,
    ...(guest.guest_en_name ? { alternateName: guest.guest_en_name } : {}),
    ...(about ? { description: about } : {}),
    ...(guest.linkedin_url ? { sameAs: [guest.linkedin_url] } : {}),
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
          ...(guest.guest_en_name ? { alternateName: guest.guest_en_name } : {}),
          url: guest.share_url,
        },
      })),
    },
  };
}

export function buildGuestStructuredData(
  guest: GuestProfile,
  description: string
) {
  const latest = guestLatestDate(guest);
  return {
    "@context": "https://schema.org",
    "@type": guestSchemaType(guest) === "Person" ? "ProfilePage" : "CollectionPage",
    name: `${guest.guest_name} · 课代表立正`,
    description,
    url: guest.share_url,
    isPartOf: WEBSITE_REF,
    // The page changes when a programme is added: the day of the newest one, as in the sitemap.
    ...(latest ? { dateModified: latest } : {}),
    mainEntity: guestEntity(guest),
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

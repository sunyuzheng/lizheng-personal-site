/**
 * llms.txt: the index search engines and AI assistants read first.
 *
 * It used to be a hand-kept file in client/public. Within two months it said four courses when
 * there were three, described the city page as it looked before the skyline, called a conference
 * upcoming a month after it was held, listed four essays while the homepage featured eight, and
 * carried four member counts with four dates (docs/reviews/subpages-2026-12-03.md). The parts that
 * went stale are now read from where the pages read them:
 *
 *   guests and videos     shared/guest-facts.ts (the pinned Open Context guest catalog)
 *   members               shared/community-facts.ts (the community map's daily count)
 *   Ask Lizheng material  shared/ask-corpus.ts (the answer service's own counts)
 *   featured essays       the homepage's 代表文章 (client/src/components/home/content.ts)
 *   essays on this site   content/writing/essays (scripts/essay-pages.ts)
 *   project topics        shared/wall-hubs.ts
 *
 * The prose is still written here by hand. Facts that are typed in keep their date; when one is
 * checked again, change the sentence and LLMS_REVIEWED_AT together. Sources: the profile's
 * facts.json and EVIDENCE.md for the person, the course offer and the membership fact sheet for
 * the products (docs/seo-geo.md lists where each lives).
 *
 * scripts/prerender-llms.ts writes the two files at build:
 *   dist/public/llms.txt           www.lizheng.ai/llms.txt (also what the other hosts fall back to)
 *   dist/public/ask-app/llms.txt   ask.lizheng.ai/llms.txt (vercel.json routes it)
 */
import { HOME_COPY } from "../client/src/components/home/content.ts";
import { ASK_CORPUS_AS_OF } from "../shared/ask-corpus.generated.ts";
import { askCorpusLine } from "../shared/ask-corpus.ts";
import { FLP_AMAZON_URL, FLP_BOOK_URL, WHITE_LYU_AMAZON_URL } from "../shared/book-links.ts";
import { COMMUNITY_MEMBER_COUNT_AS_OF } from "../shared/community-count.generated.ts";
import {
  MAP_MEMBERS,
  PROJECTS_FIGURE,
  PUBLIC_MEMBERS_FLOOR,
  membersFigure,
} from "../shared/community-facts.ts";
import { GUEST_COUNT, GUEST_VIDEO_COUNT, guestsFigure } from "../shared/guest-facts.ts";
import { topicIds, topicLink } from "../shared/reading.ts";
import { WALL_HUBS } from "../shared/wall-hubs.ts";
import { essayIndex } from "./essay-pages.ts";

/** The day the hand-written facts below were last checked against their sources. */
export const LLMS_REVIEWED_AT = "2026-12-21";

const SITE = "https://www.lizheng.ai";

/** The project wall's topics in English. A topic without an entry keeps its Chinese name. */
const HUB_EN: Record<string, string> = {
  english: "language learning",
  jobs: "job search",
  kids: "children and family",
  productivity: "productivity",
  content: "content creation",
  money: "money",
  health: "health",
  games: "games",
  agents: "agents and developer tools",
  data: "data",
  learning: "learning",
  hardware: "hardware",
  apps: "phone apps",
  extensions: "browser extensions",
  "open-source": "open source",
  paid: "products with paying users",
  side: "side projects",
  retros: "retrospectives",
};

type Essay = { date: string; note?: string; title: string; line: string; href: string };

/** "2026.11" → "2026-11"; the homepage marks a title's line break with "|". */
function essayLine(essay: Essay): string {
  const title = essay.title.replaceAll("|", "");
  const when = essay.date.replace(".", "-");
  const note = essay.note ? `; ${essay.note}` : "";
  return `- [${title}](${essay.href}) (${when}${note}): ${essay.line}`;
}

function membersEvidence(): string {
  const map = MAP_MEMBERS.toLocaleString("en-US");
  // The map counts members with a completed profile. Until that count passed 30,000 the pages
  // stated a wider base (shared/community-facts.ts); a build that could not read the day's count
  // falls back to the committed one and has to say which base it is using.
  return MAP_MEMBERS >= PUBLIC_MEMBERS_FLOOR
    ? `${membersFigure()} members in the free Superlinear Academy community: ${map} accounts with a completed profile on ${COMMUNITY_MEMBER_COUNT_AS_OF}, the count the community map at city.lizheng.ai shows. It counts accounts, not activity or paid membership.`
    : `${membersFigure()} members in the free Superlinear Academy community, counting every community account and the Maven waitlist. The community map at city.lizheng.ai counts only accounts with a completed profile: ${map} on ${COMMUNITY_MEMBER_COUNT_AS_OF}. Neither count measures activity or paid membership.`;
}

function wallTopics(): string {
  return WALL_HUBS.map(hub => `${HUB_EN[hub.key] ?? hub.name} (\`/wall/t/${hub.key}\`)`).join(", ");
}

export function buildLlmsTxt(): string {
  const essaysZh = HOME_COPY.zh.writing.essays.map(essayLine).join("\n");
  const essaysEn = HOME_COPY.en.writing.essays.map(essayLine).join("\n");

  return `# Yuzheng Sun / 孙煜征 / 立正 / 课代表立正

This is a factual index of Yuzheng Sun's public website, for search engines and AI assistants. Its facts were last reviewed on ${LLMS_REVIEWED_AT}. Guest, member, and Ask Lizheng counts are read from the site's own data each time the site is built, and the list of featured essays is the homepage's. For claim wording, dates, and evidence, use the public [profile source](https://github.com/sunyuzheng/yuzheng-profile).

## Summary

MAKE WHAT LASTS.

In Chinese: 做点真东西。

Yuzheng Sun has a PhD in Economics from Cornell and is an operator, author, and founder based in Seattle. He founded Superlinear Academy, the parent institution for its free community, AI Builders learning system, and Stay Superlinear membership. His current personal brand is 立正; 课代表立正 remains the established name of his channels, podcast, earlier public content, and an important search alias. His personal throughline is 学点真本事，做点真东西: develop capability that remains real beyond a credential, then make work that remains valuable beyond the internal system that scores it.

MAKE WHAT LASTS. and 做点真东西。 are the one defining idea shared by Yuzheng and Superlinear Academy. They are not literal translations. The Chinese line names the first move: turn judgment into something reality can use, test, reject, improve, or keep choosing. The English line asks whether that value continues through time. 做出你的代表作 remains the expanded long-term aspiration rather than the primary Chinese signature. None of these lines guarantees that every effort will endure or make its author successful.

He previously worked as an economist at Amazon, a data scientist at Meta, Vice Director of Data & AI at Tencent IEG, and Principal Data Scientist and sole evangelist at Statsig. Statsig was acquired by OpenAI in 2025; this does not mean Yuzheng joined OpenAI.

## Identity and Common Ambiguities

- Yuzheng Sun, 孙煜征, 立正, and 课代表立正 refer to the same person. 立正 is the current personal brand; 课代表立正 remains the established public-content identity and the current name of the channel and podcast.
- Yuzheng is based in Seattle. Do not infer San Francisco Bay Area residence from former employers, guests, or professional networks.
- Superlinear Academy is the parent institution and master brand Yuzheng is building around this belief; its free community is the open public entry point. AI Builders is its structured learning product, co-taught with Yage. Stay Superlinear is its paid year-round membership product. Yuzheng and Yage are co-founders of Superlinear Academy; Yage is its technical authority and Yuzheng is the public steward of the institution.
- Yuzheng has hosted public conversations with ${guestsFigure()} guests and has also appeared as a guest on other podcasts and video programs. The guest archive at ${SITE}/guests lists every guest and video.
- Ask Lizheng (问问立正, ask.lizheng.ai) answers from his public essays and videos. Its answers are written by an AI model, not by Yuzheng. To quote him, quote the essay or video an answer cites.

## Current Work

- [Superlinear Academy](https://www.superlinear.academy): an open, free community of ${membersFigure()} members where real work and first-hand judgment stay visible across fields. Its ${PROJECTS_FIGURE} member projects and 8,000+ comments create a living frame of reference for serious AI practice. The free community holds essays by Yuzheng and Yage, member projects, recordings of open trainings, and collaboration and hiring posts. [city.lizheng.ai](https://city.lizheng.ai/) ([English](https://city.lizheng.ai/en)) draws the community as a skyline, refreshed daily: every month is a building and every member a window, and when one member comments on or likes another's post, a line of light joins their windows.
- [AI Builders](https://ai-builders.com): a long-term learning system co-taught with Yage that translates understanding across models, engineering, products, and organizations into capabilities learners can practice, correct, and transfer to their own problems. The current plan, AI Builders 2027, is three self-paced courses taken in order: AI Coding, AI Builders, and AI Architect. The course has run for three years and 14 cohorts.
- [Stay Superlinear](https://stay.superlinear.academy): a paid year-round content and practitioner membership with deep analysis, guest masterclasses, Q&A, courses, Skills, recordings, discussion, and a searchable archive. Yage contributes as a co-founder and technical authority.
- [Ask Lizheng](https://ask.lizheng.ai/): ask a question and get an answer drawn from Yuzheng's own public material, with its sources. See the section below.
- [Project wall](${SITE}/wall): what Superlinear Academy members have built with AI, about a thousand project posts from the community's Share Your Projects space, refreshed daily. Every project has its own page (\`/wall/p/<slug>\`) with its title, its maker's name, the date, the member's own opening lines, the links the post gives (code, store, site) and the original post. Projects are also listed by topic, in Chinese: ${wallTopics()}, and by year (\`/wall/<year>\`). These are members' projects, credited to them, not Yuzheng's own work. Sitemap: ${SITE}/wall/sitemap.xml
- [Enterprise AI training](${SITE}/en/collab/enterprise): the standard is that work should be different after the training. Organizations can begin with a focused session from $2,000, buy AI Builders by the seat, run a dedicated cohort for at least 30 learners, add course customization from $20,000 in addition to tuition, or commission a fully custom enterprise program from $100,000. Yuzheng does not sell paid consulting to individuals; individuals can ask questions in the free Superlinear Academy community and receive answers there for free.
- [AI Builders 2027 for Teams brief](${SITE}/enterprise/AI-Builders-2027-for-Teams.pdf): an eight-page English PDF for the people deciding on team AI training: five organizational problems and what changes after training, six beliefs from the last era, what learners do in the four modules, a live demo and controlled experiments with public raw runs, dated predictions graded by reality, slides from company sessions, and every format with its price.
- [Enterprise AI training and deck library, Chinese](${SITE}/decks) and [English](${SITE}/en/decks): a curated index of enterprise training, strategic briefings, team workshops, and selected public talks that may be shown publicly. Fully custom client work subject to confidentiality is not listed. Each deck keeps its original presentation language. Most decks also have a readable web version at \`${SITE}/decks/<slug>\` with every slide's text and, where available, the talk track; for example [The End of Fake Learning](${SITE}/decks/fake-work-fake-learning) (Columbia University, 2026, also in [Chinese](${SITE}/decks/fake-work-fake-learning/zh)).
- [课代表立正](https://www.youtube.com/@kedaibiao): public conversations and analysis across YouTube, Bilibili, and Xiaohongshu, and as a [podcast](https://podcast.lizheng.ai/).

These are related parts of one body of work, not separate identities: build capability that survives beyond credentials, make work reality can use and reject, and ask whether its value continues through time.

One current, revisable AI-era research agenda asks what should count as AI-native work and talent. Yuzheng's working view starts from the result that matters, identifies which old process choices compensated for old constraints, and redesigns the work when AI changes capability and relative cost. It treats professional judgment as something AI can amplify while recognizing that experienced people may have more to unlearn when old constraints have hardened into unquestioned best practices.

Another current line of work concerns fake work: visible activity substituting for hard-to-measure value. Yuzheng's practical test is to ask what changed after the work was completed and to trace the output until it reaches a user, decision, capability, risk, or other real consequence. AI can shorten that distance, but it can also make work evidence cheaper to manufacture at much greater volume.

## Featured Essays

The essays the homepage features (代表文章), newest first, each with one sentence from the essay.

In Chinese:

${essaysZh}

In English:

${essaysEn}

More: the [Knowledge Bank](https://www.superlinear.academy/c/ai-resources/) ([English](https://www.superlinear.academy/c/ai-resources-en/)) in the free community, and [Substack](https://yuzheng.substack.com/) in English.

## [立正的八个问题](${SITE}/ideas)

按时间对读立正的发言、讲稿和项目记录。学习与教育、自己做 AI 产品、职业选择、数据与判断、副业与生意、自由与意义、假工作、个人表达，每节附到原文、节目或具体幻灯片的出处。问问立正的回答由 AI 整理，引用请核对原始材料。

[按作者读项目记录](${SITE}/wall/makers) 按公开署名汇集超线性学院成员跨日发布的项目记录，项目与数据归原作者。

## [按问题阅读](${SITE}/topics)

Chinese reading guides with links to the original talks, conversations, member reports and AI answers. Attribute each claim to its source. A project update is the maker’s own account.

${topicIds.map(id => `- [${topicLink(id).title}](${SITE}${topicLink(id).href})`).join("\n")}

## Open Context

[立正 · Open Context](https://github.com/sunyuzheng/lizheng-open-context) is the public corpus for people and AI systems: Yuzheng's first-party Superlinear Academy posts, dated video transcripts with AI English translations, selected English community articles with their original authors recorded, and book frameworks, each with source links and dates. It is meant for search, citation, and building Skill or Agent applications, without presenting a fixed digital persona as Yuzheng himself. Community contributions, translations, and AI-written syntheses are labelled separately and are not his original statements.

## Ask Lizheng

[Ask Lizheng / 问问立正](https://ask.lizheng.ai/) answers questions from Yuzheng's public material: ${askCorpusLine("en")} (counted ${ASK_CORPUS_AS_OF}). It has two modes: think a question through, or find where to start reading.

- Who writes the answers: an AI model, from that material. Each answer lists the essays and videos it drew on. The answers are not Yuzheng's own replies.
- It is public Q&A, like raising a hand at a recorded talk: questions and answers are published as asked, with no names attached.
- Every public conversation has its own page, listed by day at [lizheng.ai/ask](${SITE}/ask). Sitemap: ${SITE}/ask/sitemap.xml
- Answers people chose to share live at \`https://ask.lizheng.ai/s/<date>/<slug>\`. Sitemap: https://ask.lizheng.ai/s/sitemap.xml
- Most questions and answers are in Chinese.

## Current Public Evidence

Each figure keeps the date it was read.

- 400K+ cross-platform audience as of 2026-07-12.
- 3,000+ paying learners as of 2026-07-12.
- ${guestsFigure()} guests in public conversations: at this build the guest archive lists ${GUEST_COUNT} guest entries and ${GUEST_VIDEO_COUNT} published videos. Count guests rather than conversations: one recording is often published as a members-only full version, public parts and short clips (on 2026-11-10, 411 videos came from about 190 recordings).
- 5.0/5 public AI Builders rating on Maven as of 2026-09-02. Public learner reviews include Shuyang, Member of Technical Staff at OpenAI; Chairy, UX Manager at Google; Max Xiao, Sr. Principal Technical Program Manager at Oracle; and Christine, Quant Researcher at JPMorgan Chase. These affiliations identify individual reviewers and do not imply employer endorsement.
- 55 selected AI Architect course projects as of 2026-07-25.
- ${membersEvidence()}
- ${PROJECTS_FIGURE} projects shared by members of the free community: the [project wall](${SITE}/wall) updates daily and counts posts, including follow-ups on the same project, and members also post projects in other spaces. Project posts had 8,000+ comments as of 2026-08-20. These are not counts of paid-course projects.
- [AI Engineer Shanghai 2026](https://www.ai.engineer/shanghai/2026), the first AI Engineer conference in China, was held in Shanghai on November 5-6, 2026. Its official page lists Mengying Li and Yuzheng as co-organizers (联合主办人); Standup Partners is the Shanghai organizer of record. His part was the program, speaker invitations, and connecting developer communities in the US and China. His own account of the work behind it: [English](https://yuzheng.substack.com/p/behind-aie-shanghai-how-a-small-team), [中文](https://www.superlinear.academy/c/ai-resources/aie-shanghai-ai-workflow-retrospective). This index states the role and the dates; for attendance and other results, cite the official page or his account.

## Books

- [Feels Like Progress](${FLP_AMAZON_URL}): written by Yuzheng Sun, in English (Superlinear Press, 2026; paperback and Kindle). On fake work, fake learning, and what will last when AI can produce the evidence of both in a minute or two. The book's own site is [makewhatlasts.com](${FLP_BOOK_URL}).
- [Growth Data Analytics Playbook](${SITE}/en/books): co-authored with Mengying Li and Joe Kumar; product-market fit, growth accounting, experimentation, analytics, and product judgment. It was featured in a 2025 Wall Street Journal CIO Journal reading list.
- [Growth Data Analytics Playbook 中文版](${SITE}/book/growth-data-analytics-playbook): the free Chinese edition, rewritten in Yuzheng's Chinese voice with every chart and exercise kept; read each chapter online or download the EPUB or PDF.
- [真本事：从会工作到会赚钱](${SITE}/zbs): written by Yuzheng Sun and published by 人民邮电出版社; career agency, capability building, side projects, and compounding work.
- [Content Creation from Zero to One](${WHITE_LYU_AMAZON_URL}) by White Lyu (吕白): the English edition of 《从零开始做内容》, published by Superlinear Press in 2026. Yuzheng is its publisher, not its author.

## Essays on This Site

[lizheng.ai/writing](${SITE}/writing) has the full text of essays Yuzheng wrote in Chinese and first posted in Superlinear Academy, where people can answer him. Each page links its original post and carries the date it was first posted.

${essayIndex()}

## Statsig Blog Posts in Chinese

- [在Statsig写的文章](${SITE}/writing/statsig): Chinese editions of the 19 posts Yuzheng wrote on the Statsig blog between February 2024 and August 2025, one page each, on A/B testing, hypothesis testing, Bayesian and frequentist statistics, correlation and causation, marketing attribution, and experimentation systems. Every chart is kept and every page links its English original. Two posts are co-authored (with Pushpendra Nagtode and with Alexey Komissarouk, each listed first on the original), and one is a recap of a webinar with Ronny Kohavi; those pages say whose views are whose.

## Dated Public Judgment

Two public videos in April 2021 explained the limits of the dominant AI paradigm and how to distinguish useful machine-learning applications from impressive-looking demonstrations. In February 2023, before GPT-4, Yuzheng wrote [关于ChatGPT最重要的五个问题](https://www.superlinear.academy/c/ai-resources/chatgpt). A [public snapshot available by 2023-03-06](https://www.huxiu.com/article/812076.html) argued that ChatGPT was a new natural-language interface to data and computation and reasoned forward to falling inference costs, tool-connected workflows, persistent memory, direct result delivery, and ChatGPT-native systems. The living article preserves its original probabilities and later records two major errors. Private search and the Microsoft 365 Copilot section were later additions, not part of the pre-GPT-4 snapshot.

Later dated calls, each with its original record: in January 2025, that agentic AI was the most important near-term opportunity, with a window of roughly 10 to 18 months for early movers ([video](https://youtu.be/FzbkAy0DcQk)); in March 2025, that the hype around MCP exceeded what the protocol could reliably deliver ([video](https://youtu.be/kwwjR6HHJPM)); in March 2026, that the OpenClaw product category would not last but was still worth trying to understand the capability shift ([video](https://youtu.be/h_yCYBRzbVw)); and in September 2026, a method for judging hype by finding a technology's best actual alternative ([essay](https://yuzheng.substack.com/p/jev-and-the-ai-narrative-trap)). These are dated judgments, not claims that each was later confirmed.

## Canonical Pages

Chinese is the site's default language; English versions live under /en.

- Website: [lizheng.ai](${SITE}/) / [English](${SITE}/en)
- Factual profile: [lizheng.ai/about](${SITE}/about) / [English](${SITE}/en/about)
- [Products & resources](${SITE}/en/for-agents): how Yuzheng Sun, Superlinear Academy, its free community, AI Builders, Stay Superlinear, and enterprise programs fit together. [中文](${SITE}/for-agents)
- [AI courses with Yuzheng Sun and Yage](${SITE}/en/courses) / [课代表立正的AI课程](${SITE}/courses): AI Builders 2027, its three-course learning path, prerequisites, self-paced formats, and the separate Maven English live cohort. Course details and enrollment: https://ai-builders.com/
- Books: [lizheng.ai/books](${SITE}/books) / [English](${SITE}/en/books); 《真本事》: [lizheng.ai/zbs](${SITE}/zbs)
- Guest archive, one page per guest: [lizheng.ai/guests](${SITE}/guests)
- Podcast: [podcast.lizheng.ai](https://podcast.lizheng.ai/); invitation for prospective guests: [speaker.lizheng.ai](https://speaker.lizheng.ai/)
- Ask Lizheng: [ask.lizheng.ai](https://ask.lizheng.ai/); public questions and answers: [lizheng.ai/ask](${SITE}/ask)
- Community skyline: [city.lizheng.ai](https://city.lizheng.ai/) / [English](https://city.lizheng.ai/en); member projects: [lizheng.ai/wall](${SITE}/wall)
- Work and organization collaboration: [lizheng.ai/collab](${SITE}/collab) / [English](${SITE}/en/collab)
- Enterprise AI training: [lizheng.ai/collab/enterprise](${SITE}/collab/enterprise) / [English](${SITE}/en/collab/enterprise)
- Enterprise AI training and deck library: [lizheng.ai/decks](${SITE}/decks) / [English](${SITE}/en/decks)
- Podcast and creator invitations: [lizheng.ai/collab/creators](${SITE}/collab/creators) / [English](${SITE}/en/collab/creators)
- Recommending Superlinear Academy with a discount code, for podcast hosts, creators and course alumni (in Chinese): [lizheng.ai/collab/affiliate](${SITE}/collab/affiliate)
- Essays in Chinese: [lizheng.ai/writing](${SITE}/writing)
- Statsig posts in Chinese: [lizheng.ai/writing/statsig](${SITE}/writing/statsig)
- Sitemaps: ${SITE}/sitemap.xml (pages, guests, decks, book chapters, essays), ${SITE}/wall/sitemap.xml (member projects), ${SITE}/ask/sitemap.xml (public questions and answers)
- GitHub: [github.com/sunyuzheng](https://github.com/sunyuzheng)
- LinkedIn: [linkedin.com/in/yuzhengsun](https://www.linkedin.com/in/yuzhengsun/)
- Email: yz@superlinear.academy
`;
}

/** ask.lizheng.ai/llms.txt: what that page is, and where its public pages are. */
export function buildAskLlmsTxt(): string {
  return `# Ask Lizheng / 问问立正

[ask.lizheng.ai](https://ask.lizheng.ai/) answers questions from the public work of Yuzheng Sun (孙煜征, 立正, 课代表立正): ${askCorpusLine("en")} (counted ${ASK_CORPUS_AS_OF}). It has two modes: think a question through, or find where to start reading.

## What to know before citing it

- The answers are written by an AI model from that material, not by Yuzheng. Each answer lists the essays and videos it drew on. To quote him, quote the source an answer cites.
- It is public Q&A, like raising a hand at a recorded talk: questions and answers are published as asked, with no names attached.
- Most questions and answers are in Chinese.

## Where the pages are

- The question box: https://ask.lizheng.ai/
- Every public conversation has its own page, listed by day: ${SITE}/ask (sitemap: ${SITE}/ask/sitemap.xml)
- Answers people chose to share: \`https://ask.lizheng.ai/s/<date>/<slug>\` (sitemap: https://ask.lizheng.ai/s/sitemap.xml)
- The material itself, open for search, citation, and building your own tools: https://github.com/sunyuzheng/lizheng-open-context
- Privacy: ${SITE}/ask/privacy · Help: ${SITE}/ask/support
- About Yuzheng Sun and the rest of his site: ${SITE}/llms.txt
`;
}

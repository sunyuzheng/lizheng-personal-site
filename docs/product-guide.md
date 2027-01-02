# Products and resources guide

The public guide lives at `/for-agents` and `/en/for-agents`. It explains the relationship between Yuzheng Sun, Superlinear Academy, its free community, AI Builders, Stay Superlinear, and enterprise programs. It is a selection and source-discovery page for readers and their AI assistants.

## Ownership

- `shared/product-guide.ts`: bilingual product summaries, dated prices and access, metadata, and the CollectionPage / unordered ItemList structured data.
- `client/src/pages/ProductGuide.tsx`: visible identity, product comparison, course/membership overlap, and public source links.
- `client/src/pages/product-guide.css`: existing personal-site design tokens and responsive layout; imported by `client/src/index.css` so Node prerendering does not import CSS. Its first rules (the root, links, `.guide-wrap`, `.guide-skip`, `.guide-hero`, `.guide-eyebrow`) are shared with the courses page; everything after them is this page's alone.
- The shared navigation, sitemap, and `llms.txt` link to both language versions. Both pages use the existing complete React prerender pipeline. No JavaScript is required to read their content.

This page is a consumer of existing product facts. It does not own pricing, membership entitlements, checkout, product positioning, or the free community's access rules. Updates here do not authorize changes in those systems.

## Sources checked on 2026-12-03

Prices read again on 2027-01-01 against the course site, the Stay pages and fact sheet, and the enterprise page: unchanged, except that the USD course price now rises on 2027-02-01. The checkouts were not reopened.

| Subject | Canonical owner / evidence |
| --- | --- |
| Identity and product family | `yuzheng-profile/ECOSYSTEM.md`; personal site's About and `shared/structured-data.ts` |
| AI Builders audience, curriculum, access, price and refund | `course-marketing-system/01_offers/ai-builders-2027-offer.md` (last verified there 2026-11-19); the live course site, read 2026-12-03: three self-paced courses, lifetime access and updates, 12 months of Stay, $1,048 or ¥6,999 (the CNY price since 2026-11-14, paid through WeChat Pay or Alipay), $1,299 from 2027-02-01 00:00 Beijing time (moved from 2027-01-01; 立正 set the date and the hour, the course site has shown the date since 2027-01-01), 14-day no-reason refund |
| AI Builders checkout | Not reopened on 2026-12-03: the WeChat/Alipay purchase page renders its price with a script, and the Circle checkout was last opened in a browser on 2026-10-15. The figures above are the course site's and the offer file's |
| Stay price, access and standalone membership | `stay-superlinear-membership/docs/10-fact-sheet.md` at `origin/main`; https://stay.superlinear.academy/ and `/join/`, read 2026-12-03: Founding annual $149 / ¥999 for the first 3,000 new annual members, later $299 / ¥1,999, WeChat Pay or Alipay ¥999 for 12 months without auto-renewal, a 14-day trial for $1 / ¥8; the quarterly plan was retired on 2026-11-15 |
| Free community entry and participation | `superlinear-academy-onboarding/README.md`; https://www.superlinear.academy/community |
| Enterprise scope and planning price | This site's `EnterpriseTraining.tsx` and https://www.lizheng.ai/collab/enterprise |
| Public corpus, authorship and reuse | https://github.com/sunyuzheng/lizheng-open-context (README and per-item licenses) |
| AI answers with original citations | https://www.lizheng.ai/ask; how much material it answers from is read from `shared/ask-corpus.ts` |
| Books and member projects | `/books`, `/book/growth-data-analytics-playbook`, `/wall`; the project figure is `shared/community-facts.ts` |

No authenticated account details or payment data are included in the guide or its evidence files.

## Whether the page states prices

Every price on the page is a product's `price` and `priceNote` in `shared/product-guide.ts`, and nowhere else: the refund term sits under access, and no sentence in `ProductGuide.tsx` names a figure. `GUIDE_STATES_CONSUMER_PRICES` in that file decides whether the course plan's and the membership's price rows are shown; `false` removes both rows whole and leaves everything else. The free community's 免费 and the enterprise prices do not depend on it. The homepage has shown no course or membership price since 2026-11-16. This page keeps them: 立正 decided so on 2026-12-03, on the recommendation that a reader or an AI assistant asked what the products cost should find dated figures here rather than guess.

## Layout (2026-12-03)

The page follows the three standards of the subpages round (`docs/reviews/subpages-2026-12-03.md`). Type is the homepage's five levels in the sizes the other subpages use (38 for a chapter, 23 for an entry's title, 18 for a price, 17 and 15 for explanation, 13 for notes; 15 for what can be pressed), and on the paper ground only links are green. What left: the three all-caps English labels, the 01 to 04 numbers, the second list of the same four anchors, and the closing section whose two notes now sit above what they govern (prices and their check date above the four entries, how to cite above the list of sources). What came in: how much Ask Lizheng answers from and a link to ask.lizheng.ai, and two more sources (books, member projects).

## Maintenance

When a product owner changes prices, access duration, course languages, renewal terms, or product boundaries, review both language entries here. Reopen the official product and checkout pages before a commercial update is published. Advance `GUIDE_REVIEWED_AT` only after an actual check; it also supplies the guide's `dateModified` and sitemap date. Prices remain a dated summary; the visible guide links to the official product pages and states where current purchase terms are confirmed.

Keep source attribution separate from synthesized AI answers: articles and conversations retain their author/speaker, date, and source; Ask Lizheng and derived context point back to original material. This page grants no new content reuse rights.

## Validation

Run `pnpm check` and `pnpm build`. Inspect the emitted `dist/public/for-agents/index.html` and `dist/public/en/for-agents/index.html` without executing JavaScript: each must contain the complete localized guide, a unique h1, its own canonical, reciprocal language links, valid JSON-LD, and links to all four official destinations. Check both URLs in the sitemap and `llms.txt`, language switching, section links, desktop/mobile layout, and browser console errors.

Local preview note: Vite preview can serve the homepage fallback for extensionless directory routes, which produces a misleading hydration error (the same occurs for the existing `/about` page). Use a static preview server that internally resolves `/for-agents` to `/for-agents/index.html`, matching the existing Vercel filesystem routing, or inspect the trailing-slash preview URL. Production uses the established `cleanUrls` directory-index pattern; no new Vercel route is required.

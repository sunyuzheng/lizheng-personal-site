# lizheng.ai

The personal website and public profile of Yuzheng Sun (孙煜征 / 课代表立正).

The site is organized around one defining idea shared by Yuzheng and Superlinear Academy: **MAKE WHAT LASTS. / 做点真东西。** Yuzheng's personal thread is **学点真本事，做点真东西。** It connects his book, career choices, and the institution he is building: capability beyond credentials, followed by work beyond internal scoreboards. The site shows the work and leaves the verdict to users, reality, and time.

The site connects that belief to the intellectual foundations Yuzheng has actually developed and taught, and to the public choices and work that make the commitment inspectable. [AI Builders](https://ai-builders.com), the [Stay Superlinear membership](https://staysuperlinear.com), enterprise programs, books, tools, and public conversations show different parts of the work; they are not separate personal themes or competing homepages. The public meaning lives in `yuzheng-profile/THESIS.md`; its institutional application within Superlinear lives in `course-marketing-system/00_strategy/superlinear-brand-platform.md`.

**Live site:** [www.lizheng.ai](https://www.lizheng.ai)

## Public Content Model

- **Homepage:** a forest-green hero with the defining idea, identity and compact social links; the career path; public numbers and the organizations he has spoken to; selected work; conversations; dated public calls with their later status; recent writing; Ask Lizheng, with cited AI answers and, below it, the open corpus it answers from for anyone who wants to build their own; and the Academy he is building, including one understated enterprise line with the fully custom starting price. The header and footer are shared with the personal subpages. Full beliefs, peer quotations, and learner reviews live on About. See [`docs/reviews/homepage-redesign-2026-09-30.md`](docs/reviews/homepage-redesign-2026-09-30.md).
- **About:** factual biography, career and project relationships, and the full defining-work philosophy relocated from the homepage. The homepage curates; this page provides depth.
- **Books:** `/books` (Chinese) and `/en/books` (English) introduce the three books and link to Founding Member previews. `books.lizheng.ai` redirects to the Chinese page; the former `/book` and `/en/book` URLs redirect to their plural replacements. Public Chinese chapters and book assets retain their existing `/book/…` paths.
- **Products & resources:** `/for-agents` and `/en/for-agents` explain the product family, compare community/course/membership/enterprise options, and link to public source material for readers and AI assistants. See [`docs/product-guide.md`](docs/product-guide.md) for fact owners and maintenance.
- **AI courses:** `/courses` and `/en/courses` introduce the three-course learning path co-taught by Yuzheng and Yage, link to the official course site and Maven, and explain how courses differ from membership.
- **AI Builders:** a long-term learning system, co-taught with Yage, that turns understanding across models, engineering, products, and organizations into capability learners can practice, correct, and transfer.
- **Stay Superlinear membership:** the paid year-round content and practitioner environment.
- **Superlinear Academy:** the open, free learning and builder community.
- **Collaboration:** separate paths for organization work and podcast / creator invitations.
- **Enterprise training:** a dedicated decision page at `/collab/enterprise` (Chinese) and `/en/collab/enterprise` (English) for team enrollment, organization sessions, private cohorts, course customization, and fully custom programs.
- **Deck index:** a curated, searchable view of enterprise AI programs, briefings, and selected public workshops at `/decks` (Chinese) and `/en/decks` (English). Each public deck also has a web version at `/decks/<slug>`: every slide as a picture with its text, and the talk track where the deck ships one, generated from the public slides ([`content/decks/README.md`](content/decks/README.md)). Each deck remains owned by its original delivery project.
- **Guest archive:** the complete conversation directory; the homepage carries the smaller, selected network signal.

See [`docs/content-system.md`](docs/content-system.md) for ownership, fact sources, and maintenance rules.

Current local review materials:

- [`docs/reviews/homepage-redesign-2026-09-30.md`](docs/reviews/homepage-redesign-2026-09-30.md): homepage redesign, shared site shell, and the site-wide Tencent IEG title
- [`docs/subpage-review-2026-09-04.md`](docs/subpage-review-2026-09-04.md): short learner reviews, clearer subpage copy, and navigation/rendering fixes
- [`docs/personal-site-brand-plan-2026-08-01.md`](docs/personal-site-brand-plan-2026-08-01.md): homepage job, emotional sequence, authority pattern, and implementation decisions
- [`docs/social-bios-2026-08-01.md`](docs/social-bios-2026-08-01.md): platform-specific signatures and bios ready to paste after review
- [`docs/creator-collaboration-invitation-power.md`](docs/creator-collaboration-invitation-power.md): the objective, evidence logic, technical system, and success signals for podcast and creator invitation surfaces

## Stack

- **Frontend:** React 18 + TypeScript + Vite + Tailwind CSS v4 + Shadcn UI
- **Routing:** Wouter (client-side SPA + build-time prerendering for books, guests, collaboration pages, and deck web versions)
- **API:** Vercel Edge Function for the optional 《真本事》 AI advisor; same-origin Ask Lizheng proxy to Builder Space ([contract](docs/ask-lizheng.md))
- **Deployment:** static Vite output on Vercel; the Express bundle is retained for non-Vercel Node hosting
- **Verification:** Vercel builds `main` on push. GitHub Actions runs the full site checks on pull requests or when someone starts **Verify site** manually.

## Ask Lizheng

The [homepage question box](https://www.lizheng.ai/#ask-lizheng) hands questions to [ask.lizheng.ai](https://ask.lizheng.ai/). The standalone page lets readers start with their own question or adapt one from the public feed. The [public archive](https://www.lizheng.ai/ask) keeps a conversation and its follow-ups together.

Edit the standalone UI in [ask-lizheng](https://github.com/sunyuzheng/ask-lizheng). To ship it here, run `pnpm sync:ask-app ../ask-lizheng` from this repository with a clean, current checkout of the source, then `pnpm test:ask-lizheng`. The sync builds the page and shared shell, records the source commit in `client/public/ask-app/version.json` and keeps the previous release’s assets for open tabs. It does not update question records. See the [integration guide](docs/ASK_LIZHENG_INTEGRATION.md).

## Local Development

```bash
pnpm install
pnpm dev        # → http://localhost:3000
```

Before pushing an approved change to `main`, check the affected behavior locally. For copy or layout, preview the edited pages. For code changes, run `pnpm check` and the relevant tests (`pnpm test:ask-lizheng`, `pnpm test:guests`, `pnpm test:decks` or `pnpm test:discovery`). Use `pnpm build` to check generated pages and changes to the build itself. Release a committed change with `./deploy.sh`: it runs the type check and every test, builds without taking the domain, checks that the build starts, switches the domain, checks the live pages and pushes to `main`, stopping at the first failure. Then check the changed URLs; checks beyond that should match the size of the change.

The guest catalog sync still checks, tests and builds its generated snapshot before pushing. The daily community map and project wall refresh writes directly to Vercel Blob.

## Project Structure

```
client/src/pages/    ← Home, books, deck index, guest archive, collaboration pages, NotFound
client/public/       ← Static assets (avatars, book cover, profile photo)
shared/              ← Canonical page metadata, public deck index, and deployed guest snapshots
server/              ← Optional Express static host
api/                 ← Vercel Edge Function (AI chat endpoint)
scripts/             ← Guest sync and static-page prerender scripts
docs/                ← Content system, narrative, and guest maintenance guides
```

See `QUICK_START.md` for common update tasks and deployment details.

## 私人运营入口

问问立正现有提问的私人后台与权限、统计边界见[运营后台说明](docs/ask-ops.md)。后台候选与问答APP的完整保存升级分开发布。

社区播客嘉宾报名位于[`/guest-intake`](https://www.lizheng.ai/guest-intake)，姜喵的管理入口为[`/ops/guest-intake`](https://www.lizheng.ai/ops/guest-intake)。页面、数据和独立管理权限见[嘉宾资料收集说明](docs/guest-intake.md)。

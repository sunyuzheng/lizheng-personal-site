# Homepage Narrative

> **Superseded on September 30, 2026:** the reading sequence, navigation and layout below are replaced by the redesign recorded in [`reviews/homepage-redesign-2026-09-30.md`](reviews/homepage-redesign-2026-09-30.md). The **Evidence and boundaries** section remains in force.

Updated September 29, 2026. This brief records the reviewed homepage narrative and clarity revision, approved for publication on September 29. Subsequent public changes require review and approval. Personal facts and philosophy remain owned by `yuzheng-profile`, not this page brief.

## The page’s job

A visitor should quickly recognize Yuzheng, understand what his experiences have led him to care about, and find his conversations, writing, books, Academy, or a way to work together.

Keep the personal signature **学点真本事，做点真东西。** and the English **MAKE WHAT LASTS.** The Academy is his principal current work. His homepage introduces the person and his work while making consequential credentials and peer recognition visible early. The scale of his enterprise practice belongs with the enterprise work later on the page. Detailed course formats and procurement choices remain later in the page or on their dedicated surfaces.

## Reading sequence

1. **Hero — identity and an immediate choice.** Founder, author of 真本事, co-author of Growth Data Analytics Playbook, and interviewer. Book names are subtle inline links without underlines; the English book points directly to Amazon. Keep the readable credentials, full Acquired photograph, free-community CTA and conversation CTA. Chinese social links are B站, 小红书, YouTube, and LinkedIn; Substack, GitHub and email remain in the footer.
2. **Founder motivation — immediately after the hero.** Keep `我为什么创办超线性学院。` / `Why I founded Superlinear Academy.` Lead with the user-approved three-part narrative: the transformation recognized in 2023; AI as both a flood reshaping careers and education and a second Renaissance of individual self-discovery and liberation; and the founder's commitment to teaching people to harness AI and building a city for creators. The opening links to the Knowledge Bank version of the 2023 essay (https://www.superlinear.academy/c/ai-resources/chatgpt); `学会游泳与造船` links to AI Builders. The word “Florence” links to the published Knowledge Bank essay “AI会带来第二次文艺复兴，我们需要自己的佛罗伦萨” (https://www.superlinear.academy/c/ai-resources/ai-second-renaissance-florence), using the same inline style as the swimming/boat-building link, with no additional reading entry. This is the current concise expression of his longstanding judgment and ambition, not a claim that the 2023 article used these exact metaphors. Place the preserved Tencent 30-person team and early Statsig biography beside the vision on desktop and after it on mobile, with the career line and About link. Do not infer resignation or any other reason for leaving Statsig. Preserve `OpenAI收购团队早期成员`; the biography explicitly names Statsig as the company later acquired. Follow with one compact group of four peer endorsements: Liu Jia, Wei Manfredi, Vijaye Raji, and Dai Yusen. Names, roles, and faithful short excerpts remain visible; one link goes directly to all four full quotations on About.
3. **Conversations.** The September 10 update replaces mixed channel thumbnails with unbranded editorial covers: a topic and short headline on the left, a real portrait on the right, then a clear guest name and significant role below. Topic choices come from the actual episode titles, covers and content, showing the range and depth of the conversations. Twelve guests appear in four wide-desktop columns, two intermediate columns and one mobile column. Chinese includes Howie Xu; English retains Gergely Orosz. Roundtables are identified explicitly. Preserve the separate meanings of 200+ conversations and 400K+ followers. Curation, sources and the publication status are recorded in `docs/reviews/conversations-2026-09-10.md`.
4. **Writing and dated arguments.** Keep the three Knowledge Bank article titles and reading reasons. Place the April 2021 and pre-GPT-4 February 2023 records here so dated judgments sit beside the writing. All homepage links to the 2023 essay use its Knowledge Bank version, which includes later review; label it “Read the 2023 essay,” rather than describing this updated version as a fixed historical snapshot.
5. **Books and open context.** Keep both covers and descriptions, the full launch photograph, co-authors, Julie Zhuo, and the WSJ reading-list mention. The English book cover/title also goes directly to Amazon. Vijaye’s excerpt appears with peer recognition earlier on the page; his full book quotation is available on About. Retain the public context repository link.
6. **Academy.** Introduce the institution Yuzheng is building with a short personal paragraph, member/project scale, the Yage conversation image and attribution, and a free-community route. Keep AI Builders and Stay Superlinear as compact subordinate entries with clear descriptions and direct product routes. The public membership destination is `https://stay.superlinear.academy`.
7. **Enterprise work.** Keep the actual DoorDash training photograph, a short description of team work, and the enterprise-page link. A clearly labeled `Fully custom enterprise AI programs · $100,000+` line belongs here, alongside the scope and enterprise-page link. Other reference pricing and procurement choices live on the enterprise page. The DoorDash caption describes training and does not imply that this publicly shown client purchased the fully custom offer.
8. **Invitation and footer.** Free community and cooperation, with complete social routes and the shop link in the footer.

## Navigation

Desktop: About me / 关于我; Content / 内容 dropdown; Superlinear / 超线性学院; Collaborate / 合作; language switch and free-community action.

Content contains conversations, writing, books, and talks/slides (`演讲资料` in Chinese). Mobile exposes the same links in two clear groups with 44px targets. The dropdown and mobile menu close with Escape; selecting a section closes the menu before scrolling.

Chinese social accounts:

- B站: `https://space.bilibili.com/491306902`, from the personal fact source.
- 小红书: `https://www.xiaohongshu.com/user/profile/62a402140000000019029369`. Account ownership was checked against the platform’s official creator activity page, which identifies `课代表立正` and this user ID.

## Evidence and boundaries

- Never showcase members’ projects as Yuzheng’s own representative work. Since 2026-11-30 (立正) the homepage may show them as what they are: the project wall’s chapter sits under the city, says these are members’ projects, and every picture on the wall carries its maker’s name (docs/project-wall.md). Before that, this line read “Community scale may describe the institution without adding a member-project gallery.”
- Preserve strong credentials and real evidence. Compression removes repetition and moves detail to its appropriate context.
- Keep the two `CourseReviews.tsx` excerpts on About, after current work. EZ’s excerpt is the complete opening sentence that evaluates the course’s structure, live demos, principles and mental models, with a faithful Chinese translation. `PeerEndorsements.tsx` owns the four full peer quotations and their homepage excerpts; it replaces the former separate education/book quotation copies. Employer names remain reviewer attribution, not employer endorsements.
- Preserve the real photographs, book quotation, article titles, guest identities, and product destinations.
- The full philosophy remains on About in `DefiningWork.tsx`; it is not expanded into another required homepage introduction.
- Do not turn the career narrative into a claim that every transition was a voluntary resignation. Do not imply employment at OpenAI or participation in its later acquisition of Statsig.
- Existing English/Chinese canonical routes, hreflang, structured data, SEO dates, and prerendered body content remain complete.

## Visual rhythm and proof density

The homepage uses a centered 1200px outer content width and consistent gutters. Writing sits on an inset green surface, with its heading, article text and dated arguments sharing clear alignment. Cards use spacing instead of multiple competing left indents, and reading links align at the bottom on desktop.

## September 29 clarity revision

- The founder story keeps the flood, Renaissance, swimming, boat-building, and city metaphors, then connects them to courses for using AI at work and a community for sharing projects and exchanging methods.
- Conversations explicitly belong to Yuzheng as the host. The introduction tells visitors that they can open a guest card to watch the interview. Public interviews do not imply membership access to every guest. The first row retains Tian, Bi, and Xin, and brings Raji forward to combine research, entrepreneurship, and career choices.
- The writing section names its subject and explains that it contains selected essays and earlier public arguments. It does not promise a publication schedule or describe historical arguments as recent.
- The open-context entry explains AI search, Q&A, and research, and points to the GitHub library. The current library includes solo presentations and structured public dialogue transcripts, with guest identities and programme relationships maintained in Open Context.
- The free-community section lists reading and public training, project sharing, and technical discussion. The two paid entries state their course or membership format. Member masterclasses and monthly live Q&A remain distinct from the free community. Membership routes use `https://stay.superlinear.academy`.
- Enterprise training explains two goals: a shared way to define tasks, prepare context, choose technical approaches, check results, and leave methods for colleagues to reuse; and the ability to turn professional judgment into tools and products while taking responsibility from problem selection through delivery. These are teaching goals grounded in existing course methods, not measured outcomes from the photographed DoorDash session or a promise of additional team services with self-study seats.
- Compact peer endorsements show the existing quotation subjects. Liu and Raji excerpts use longer exact passages from the full approved quotations so readers can see what the praise refers to. Full quotations on About remain the source.

In this personal-page context, compression should reduce repeated explanation rather than hide valuable recognition from readers who will never enter About. Four short, visible peer excerpts after the story provide breadth without four full testimonial panels. Full quotes remain directly reachable at `/about#endorsements` and `/en/about#endorsements`; route scrolling must honor those fragments.

The $100,000 line signals the scale of a clearly named enterprise engagement. It does not claim that all training costs that amount, or that a displayed training customer purchased this scope. It remains visible on the homepage within enterprise work, where the scope gives it context. The hero stays focused on the person, books, and conversations.

## Acceptance

Inspect desktop, 390px, and 320px layouts in both languages, including natural line breaks, horizontal overflow, image loading, navigation, touch targets, and the relocated About reviews. Compare story position and page height at the same viewport; this measures reading order and density, not a conversion-rate increase. Type checking, production build, and prerendering must pass. Show the final diff and local preview before any public push or deployment.

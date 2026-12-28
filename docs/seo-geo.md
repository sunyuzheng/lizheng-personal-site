# lizheng.ai SEO / GEO 维护说明

上次全站体检在2026-12-03。2026-12-21这次更新覆盖「按问题阅读」和公开资料之间的链接。文末收录数据保留原观测日期。

## 原则

GEO 不是一套独立于 SEO 的标签或提示词。对这个站最重要的是：

1. 关键事实与判断直接存在于初始 HTML，不依赖爬虫执行 JavaScript。
2. 中英文页面各有稳定 URL、self-canonical 和 reciprocal hreflang。
3. 人物、别名、履历、Seattle、当前项目和常见误解在可见页面中说清楚。
4. JSON-LD 只用来消除歧义，而不是堆关键词。所有页面共用 `https://www.lizheng.ai/#person`。
5. 日期、数字与书目信息必须可核对；不知道真实更新日期时，sitemap 宁可不写 `lastmod`。每页的 `lastModified`（`shared/page-meta.ts`、`shared/collab-meta.ts`、`shared/courses.ts`、`shared/product-guide.ts`）同时是 sitemap 的 `lastmod` 和页面的 `dateModified`，正文改了就跟着改；`pnpm page:dates` 把每页写的日期和这页文件最近几次提交并排列出来，供核对。
6. `llms.txt` 是辅助索引，不代替网页正文。它在构建时由 `scripts/llms-txt.ts` 写出：数字读站内的事实模块，代表文章读主页自己的那份列表，所以不再手工维护，也不会和主页各说各的。
7. 人物事实以 `yuzheng-profile/facts.json` 与 `EVIDENCE.md` 为准；公开个人主线与各项目关系从 `CONTEXT.md`、`ECOSYSTEM.md` 选择性呈现。内部 `yuzheng-context-private/` 只帮助决策，不得被搜索引擎或公开页面直接读取。

## 当前路由

2026-09-30起中文是默认语言：中文页面用不带前缀的路径，英文版统一放在`/en`下。旧的`/zh`和`/zh/…`地址308跳转到对应的中文路径（`vercel.json`）。

| 中文                 | 英文                    | 任务                                     |
| -------------------- | ----------------------- | ---------------------------------------- |
| `/`                  | `/en`                   | 人物主线                                 |
| `/courses`           | `/en/courses`           | 课代表立正与鸭哥的AI课程、三门课学习路线与官方报名入口 |
| `/about`             | `/en/about`             | 中性事实、履历、项目关系与口径澄清       |
| `/books`             | `/en/books`             | 三本书与Founding Member领取入口            |
| `/collab`            | `/en/collab`            | 演讲、企业项目与长期合作                 |
| `/collab/creators`   | `/en/collab/creators`   | 播客与视频节目邀请                       |
| `/collab/enterprise` | `/en/collab/enterprise` | 企业AI培训                               |
| `/decks`             | `/en/decks`             | 企业AI培训、战略汇报、公开演讲与课件索引 |
| `/decks/<slug>`      | （按deck原语言，一个地址） | 每套deck的网页版                         |
| `/for-agents`        | `/en/for-agents`        | 产品与资料指南：机构关系、四个产品、公开资料入口 |
| `/zbs`               | （只有中文）            | 《真本事》                               |
| `/guests`、`/guests/<slug>` | （一个地址，页内切换语言） | 嘉宾目录与每位嘉宾一页            |
| `/guests/<slug>`（梁津晶、Ethan Evans、Marco Casalaina） | `/en/guests/<slug>` | 有独立英文版的嘉宾页 |
| `/guests/<slug>/<日期>` | `/en/guests/<slug>/<日期>`（有英文版的嘉宾用英文谈的那几期） | 一期访谈的全文，一次录音一个地址 |
| `/wall`、`/wall/p/<slug>`、`/wall/t/<主题>`、`/wall/<年>` | （只有中文） | 成员项目墙，每篇公开记录、主题、年份各一页 |
| `/topics`、`/topics/<slug>` | （只有中文） | 按问题阅读，连接讲稿、对谈、公开问答与成员项目记录 |
| `/ask`、`/ask/<日期>/<slug>` | （只有中文）     | 问问立正的公开问答：列表和每段对话一页   |

2026-10-21起书目规范地址为`/books`与`/en/books`，旧`/book`与`/en/book`308跳转到新地址。`books.lizheng.ai`是书目的短入口，308跳到`https://www.lizheng.ai/books`；`books.lizheng.ai/en`跳到英文书目。目录、语言切换、canonical、hreflang与sitemap统一使用新地址。

`/book/growth-data-analytics-playbook` 是《Growth Data Analytics Playbook》中文版：目录页加每章一页（`/1`到`/10`、`/conclusion`），由 `scripts/book-pages.ts` 在构建时写成静态HTML，全文在初始HTML里，只有中文、没有英文对应页；`/books` 与首页代表作链接到这里。来源与重建方法见 `content/books/growth-data-analytics-playbook-zh/README.md`。这些章节和既有`/book/`静态资源地址保持不变。

`/writing` 是立正写的50篇中文长文（2026-12-27起，当天先放16篇，再加34篇），都发在超线性学院，这里每篇一页全文（`/writing/<slug>`），由 `scripts/essay-pages.ts` 在构建时写成静态HTML，只有中文。社区原帖留着：Circle没有给帖子设canonical的地方，所以只能靠内容和链接让搜索引擎认这一份；站上已有同题页面的不放；JSON-LD的 `discussionUrl` 指向原帖。立正2026-12-27的原话：「是利用社区内容提升我个人主页权重 seo和aeo 因为社区内容我都是fully own的」。选文标准、没有放的几篇和重建方法见 `content/writing/essays/README.md`。

`/writing/statsig` 是立正在Statsig博客写的19篇文章的中文版：列表页加每篇一页（`/writing/statsig/<原文slug>`），由 `scripts/writing-pages.ts` 在构建时写成静态HTML，全文在初始HTML里，只有中文；每页链接英文原文，JSON-LD用 `translationOfWork` 指向原文。入口在 `/writing` 和关于页「经历」，首页不放。来源与重建方法见 `content/writing/statsig-blog-zh/README.md`。

`/decks/<slug>` 是每套已公开deck的网页版（15页，2026-10-09起）：每页一节，截图加这页的文字，deck自带讲稿时讲稿作正文，全部在初始HTML里；由 `scripts/deck-pages.ts` 在构建时写成静态HTML，内容来自 `content/decks/pages/`（从公开幻灯片读出，见 `content/decks/README.md`）。页面语言跟deck原语言走，不另做翻译；只有哥伦比亚《假学习的终结》有中英两版，互相hreflang；这两页是手写的精做版（`scripts/decks/fake-learning-feature.ts`），JSON-LD用 `Article`，`isBasedOn` 指向幻灯片，`citation` 列出六个研究来源，图表数字也写在可展开的表格里。JSON-LD用 `PresentationDigitalDocument`，作者是 `#person`，`associatedMedia` 指向幻灯片。幻灯片页（`/slides` 或外部域名）不进sitemap；挂在本站的幻灯片canonical指向网页版。

`/zbs` 与 `/guests` 是中文为主的内容页。问问立正公开的问答在 `/ask`（列表）和 `/ask/<日期>/<slug>`（每段对话一页），由函数在服务端渲染，另有 `/ask/sitemap.xml`；收录规则见 [ask-lizheng.md](ask-lizheng.md) 「公开问答页与搜索」。嘉宾目录和嘉宾页只有一个地址：直接打开是中文，从英文页面点进来保持英文，页头的语言按钮原地切换，不产生新地址。

### 不在 www 上的页面

| 地址 | 是什么 | 这一层怎么处理 |
| --- | --- | --- |
| `podcast.lizheng.ai/` | 播客页。`www.lizheng.ai/podcast` 是同一页 | 两处的 canonical 都指向 `podcast.lizheng.ai/`，所以只算一页 |
| `speaker.lizheng.ai/` | 嘉宾邀请页。`www.lizheng.ai/speaker` 是同一页 | 同上，canonical 指向 `speaker.lizheng.ai/`。它在站点地图里（2026-12-03立正定：保留） |
| `ask.lizheng.ai/` | 问问立正的提问页，整页由脚本画出来 | 构建最后一步往成品里写结构化数据（`WebPage` 加 `WebApplication`），并在 `<noscript>` 里加标题和「依据多少材料」一句；同步来的源文件和 `shared/ask-app-shell.js` 不动。它有自己的 `robots.txt` 和 `llms.txt`（`vercel.json` 按域名转到 `ask-app/` 下） |
| `city.lizheng.ai/`、`/en` | 社区地图「我们在建一座城」，画在画布上 | 构建最后一步往两种语言的成品里各写一段结构化数据（`WebPage`，`about` 指向超线性学院）；标题、描述、地址读页面自己的页头 |
| `books.lizheng.ai` | 书目的短入口 | 308 跳到 `www.lizheng.ai/books` |

这几个域名没有自己的站点地图：它们的 `robots.txt` 都写着 `https://www.lizheng.ai/sitemap.xml`（播客、邀请、城三个域名直接拿到 www 的 `robots.txt`；问问立正的那份单独加了这一行），站点地图协议允许这样由另一个域名的地图代为列出。所以 `www.lizheng.ai/sitemap.xml` 末尾列着 `podcast.`、`speaker.`、`ask.`、`city.lizheng.ai` 的首页（和主站的条目一样，由 `scripts/prerender-guests.ts` 的 `buildSitemapXml` 列出；这个脚本名字里有 guests，实际是全站的预渲染和站点地图脚本）。

站点地图里不写 hreflang：每组中英文页面在页头已经互相标了 `hreflang`，两处都写只会多一处要对齐的地方。

## 首页（2026-09-30改版后）

- 标题：用首屏那句话（2026-12-21起），名字在前。首屏的话换了，`shared/page-meta.ts` 里的标题和分享图一起换；`tests/home-share.test.ts` 会查标题里有没有那句话。
- 分享图：`/og/home-zh.jpg`与`/og/home-en.jpg`，1200×630 JPG，由 `pnpm home:og` 按首屏的字画出来（`scripts/home-og.ts`）：肖像、名字、头衔、那句话、城和水里的佛罗伦萨，不印嘉宾数。地址在 `shared/home-og.ts`，重画一次就把 `?v=` 加一：各平台按网址存图，网址不变，可能一直用旧图。没有自己分享图的页面（课程、专题、问答等）也用这两张。WebP在LinkedIn、微信等平台显示不稳定，分享图一律用JPG。
- JSON-LD：首页图谱除人物与机构外，还包含三本书（《Feels Like Progress》《Growth Data Analytics Playbook》《真本事》）、主页「代表文章」里的每一篇（`Article`，中文页8篇、英文页7篇）和`立正 · Open Context`（Dataset）。文章这一组直接读主页自己的列表（`client/src/components/home/content.ts` 的 `writing.essays`），主页换了文章，结构化数据跟着换，不用再改 `shared/structured-data.ts`。2026-12-03之前这里手写着一本书、两篇文章，主页早已换成三本书、八篇。
- 公开语料：首页问问立正卡片下方链接[`lizheng-open-context`](https://github.com/sunyuzheng/lizheng-open-context)（「想自己做一个？」），`llms.txt`有单独一节。
- 社区地图的数据在Vercel Blob上，由浏览器读取，不进初始HTML，也不产生成员主页的可抓取链接。

## 按问题阅读及出处

- `content/reading.ts` 维护每个问题的导读和原始出处。先确定读者在做哪一个决定，再选择能解释这件事的讲稿、问答、访谈和项目记录。`shared/reading.ts` 维护路径和反向链接，新增导读时同步核对来源、版本、日期和回链。没有可核实的实例时保留原页。
- 问答只读取已经公开的回答中列出的来源。按视频编号查嘉宾页，按项目原帖网址查项目墙。另一个剪辑版本必须能在同一份 Open Context 发布清单里找到唯一对应的正片。原回答的出处和时间点保留。项目文件不可用时省略项目链接。刷新方式见 [嘉宾数据](guest-data.md)。
- `shared/guest-reading.ts` 中的解读按场次核实说话人，链接到已公开的原始摘录。嘉宾介绍、立正发言和成员自述各归其主。涉及投资关系时给出说明。新增一段导读时用实际编辑日期更新对应页，节目顺序仍按播出日期。
- `shared/wall-reading.ts` 只用核对过的原帖编号串联同一作品。另有作品须匹配已公开的社区地图作者标识。不能用显示名推断身份。交易额、承诺收入、试点洽谈分开叙述。标题由作者更新后，重新核对之前的补充说明。作者原帖和原文摘录保持原样。
- `pnpm test:guests` 和 `pnpm build` 校验节目锚点、讲稿页码、反向链接与结构化数据。发布前还要以未登录身份打开本次涉及的问答和项目，确认仍然公开、出处正确且没有撤回。若有撤回，撤掉对应导读中的引用并重新检查。
- 发布后先走一遍 `/ask/2026-10-09/choose-coding-agent` → 梁津晶访谈 → RoyceLee的项目 → 多Agent专题，再从AI副业讲稿第18页核对两个项目日期。检查问答能否沿原有出处继续阅读。
- 在 Search Console 按 `/topics/`、`/guests/`、`/ask/20`、`/wall/` 分开看同一批网址。先核对抓取与收录，再对比发布前后各28天的非姓名搜索词、展示和点击。Google 的生成式AI展示和普通网页报告有重叠。Vercel 的站外来源只反映传入来源的访问。两者都不能证明某句话被哪个平台采用。

## 访谈全文

`/guests/<slug>/<YYYY-MM-DD>` 是一期访谈的全文，2026-12-27起。标题就是那期节目的问题，正文按章节分段，标出说话人，每段的时间能点回原视频。全文在初始HTML里，不靠脚本；构建时由 `scripts/prerender-transcripts.ts` 写成静态页，所以站内链接用普通 `<a>`，不走前端路由。

- 一次录音只有一个地址。短片段和完整访谈内容重合时，链接指到完整访谈那一页，不另做一页。同一天有两期的，后一期加 `-2`。
- 不到900字的页面 `noindex`，也不进sitemap。
- 用英文谈的，正文是英文。嘉宾有英文版时放在 `/en/guests/` 下；中英字幕都有的（Marco Casalaina）各一页，互相用hreflang指向。
- 今后访谈全文放在这里，社区放提要和讨论，两边互相链接。社区里已经有排名的旧帖不搬。

文字怎么来、新节目怎么补，见 [guests-maintenance.md](guests-maintenance.md) 的 Interview transcripts。

## 构建与发布检查

产品与资料指南位于`/for-agents`与`/en/for-agents`，为人和AI助手提供机构关系、产品适用场景、价格与权限摘要，以及公开资料入口。两页直接预渲染完整正文，使用self-canonical、双向hreflang和CollectionPage / ItemList结构化数据；从共用导航、页脚、sitemap与`llms.txt`可发现。产品事实owner、核对日期与维护方式见[product-guide.md](product-guide.md)。

- `pnpm check`
- `pnpm build`
- `pnpm test:transcripts`（英文页的引语在字幕里找得到、时间对得上章节、全文页链接都有对应页面）
- `pnpm test:discovery`（`llms.txt`、`/for-agents` 的价格只在一处、子域名页头）与 `pnpm test:decks`（标题和描述的宽度）
- `vercel build --yes`
- 标题不超过70列、描述不超过约300列（一个汉字算2列，`scripts/search-text.ts`）。
- `dist/public/llms.txt` 里的每个站内链接在构建成品里都有对应的页面。
- 核心页初始 HTML 内存在唯一 `h1` 和完整正文。
- sitemap URL 与 canonical 一一对应，不含 `changefreq` 或 `priority`。
- 不存在的页面和资源返回 404，不是首页 HTML。
- 每组中英文页面（如`/`与`/en`、`/about`与`/en/about`）有双向hreflang，`x-default`指向中文页；旧的`/zh`地址返回308。
- JSON-LD 可全部 parse，书的 ISBN、出版社与日期和可见正文一致。

## 发布后

1. 用线上 URL 重新检查 200 / 308 / 404、canonical、hreflang、robots 和 sitemap。
2. 只对本次真实更新的 URL 提交 IndexNow。验证文件是 `/689b140bbc4b350173aa574f3cb9609f.txt`。
3. 在 Google Search Console 检查索引与查询；在 Bing Webmaster Tools 检查 AI citations、grounding queries 和 citation share。
4. 在 Vercel Analytics 单独观察 ChatGPT 的 `utm_source=chatgpt.com` 引用流量。

## 站外剩余项

“课代表立正”的品牌词目前有两类站外冲突：

1. `www.superlinear.academy` 的未登录首页是动态 Feed。Circle sitemap 中还有大量公开成员自我介绍，搜索引擎可能把成员简介拼进 Academy 的摘要。应在 Circle 后台把未登录首页改成一张可控的公开 Page，并关闭 `Say Hello` 对未登录访客的可见性与用户 profile indexing；不要只改 meta description，也不要靠 `robots.txt` 隐藏已经收录的页面。
2. `lizheng.carrd.co`、`superlinear-web-link.lovable.app`、`superlinear-growth-hub.lovable.app` 和 `lizhengai.vercel.app` 仍在公开提供旧版履历与数字。先稳定新版主站，再对可控副本做服务器永久跳转；做不到真跳转的旧平台应 `noindex` 或下线，最后通过 Google / Bing 站长工具重新抓取。

不要在本仓库里用 canonical 假装能解决站外冲突。Circle 的社区访问权限也不能仅靠导航隐藏或 `robots.txt` 代替。

后续最值得新增的内容不是批量 SEO 文章，而是少量有原始日期、证据、后续发展和自我修正的观点页。在原始文字稿与证据未整理好之前，不为了“GEO”凭空生成。


## 课程搜索与嘉宾结构化数据

- `/courses`与`/en/courses`承接「课代表立正的AI课程」「立正AI课程」「AI Builders」等查找课程的需求。先说清讲师、学习路线、适合人群、自学与英文直播方式，再直接链接`https://ai-builders.com/`与Maven；价格和交易条件继续由课程官网维护。
- 三门课的角色和课程／Stay权限关系以`course-marketing-system/01_offers/ai-builders-2027-offer.md`与`05_assets/current-course-curriculum-ledger.json`为源。页面正文与JSON-LD共用`shared/courses.ts`，预渲染进入初始HTML，并出现在导航、sitemap与llms.txt。
- 课程的跨站实体标识沿用`https://ai-builders.com/#course`，立正沿用`https://www.lizheng.ai/#person`，鸭哥沿用课程站的`https://ai-builders.com/#wangyan`。不另造同一课程的销售实体。
- 课程页出站点击记录为Vercel Analytics的`Course Link`，只含目标站、hero／enrollment位置和语言。
- 嘉宾条目只有`entity_type=person`使用`ProfilePage`与`og:type=profile`。组合、虚拟角色、匿名标签或未决身份保留其`Thing`实体，以`CollectionPage`整理相关节目，避免为满足人物富结果而伪造`Person`。
- 部署后核对新页面及受影响嘉宾页的初始HTML，再在Search Console验证ProfilePage修复、检查新课程页的收录与查询表现。已发现未收录不等于页面代码故障；不要承诺提交后即收录或排名。

## 不执行脚本的读者在每类页面读到什么

多数AI助手取网页时不执行脚本，只读第一次返回的HTML。2026-12-03对构建成品逐页量过（字数是 `<main>` 里的可读文字，一个汉字算一个字）：

| 页面 | 读得到 | 薄在哪 |
| --- | --- | --- |
| 主页、关于、课程、书、合作、企业培训、《真本事》、课件索引、`/for-agents` | 全文。中文页1,300到8,000字 | 没有 |
| 课件网页版（19页）、增长书各章（12页）、Statsig文章（20页） | 全文，最短的也有1,300字 | 没有 |
| 嘉宾目录 `/guests` | 每位嘉宾的名字、身份和链接 | 没有 |
| 嘉宾单页（158页） | 名字、一行身份、节目里的一句介绍（130位有）、每期节目的标题和日期 | 最薄的一类：中位数389字，83页不到400字。读不到这位嘉宾聊了什么 |
| 按问题阅读 `/topics/…` | 问题、导读、原始出处、相关问答与下一篇导读 | 没有 |
| 问问立正公开问答 `/ask/…` | 问题、回答全文、出处，以及核对成功的节目、项目或导读链接（服务端写好） | 没有 |
| 项目墙 `/wall` | 标题、一句话、18个主题和3个年份的链接；`<noscript>` 里有最新80个项目的链接 | 入口页本身只有386字，是图墙。每个项目、主题、年份各有一张写全了的静态页，都在 `/wall/sitemap.xml` 里。训练类爬虫按 `robots.txt` 不进这一块，是有意的 |
| `ask.lizheng.ai` | `<noscript>` 里的标题、一句说明、依据多少材料、去公开问答的链接；页头的结构化数据 | 提问本身要脚本。读内容应去 `/ask` |
| `city.lizheng.ai` | 标题和一句说明；页头的结构化数据 | 成员和连线在画布上，数据由浏览器从Vercel Blob读，不进HTML，也不想进（成员信息） |
| `podcast.lizheng.ai`、`speaker.lizheng.ai` | 全文，411字和748字 | 播客页偏短：节目单在嘉宾目录里 |

嘉宾单页是现在最值得充实的一类：Search Console 里除了他本人的名字，带来搜索展示最多的就是嘉宾的名字（见下一节）。可用的材料在 Open Context：420期有嘉宾的节目里，297期有公开的逐句文字稿（`corpus/dialogues/<id>.json`，每句带时间码），节目简介只有15期存了（`catalog/guests.json` 的 `sources[].description`；这个字段是2026-11-10才加的，收录字幕时顺手存、已有的不覆盖，更早的四百来期没有回填），没有章节和摘要。要让嘉宾页写出「这期聊了什么」，先要在 Open Context 里把简介回填或者从文字稿整理出要点；本仓库只读它的发布快照。

## Search Console 快照（2026-12-03，只读）

属性 `https://www.lizheng.ai/`。已收录351页，未收录276页：其中238页是「已抓取、尚未收录」，列出的170个例子全是 `/ask/<日期>/<slug>` 的公开问答（87个）和 `/wall/p/<slug>` 的项目页（82个），外加 `/wall` 入口页，都是12月1日刚抓的；另有18页「已发现、尚未收录」、9页 noindex、9页跳转、2页是带正确 canonical 的另一个地址。已收录的例子里有主站各页和嘉宾页。这两类新页面数量大、上线不久，属于谷歌自己排队的状态，不是页面代码的问题。

近三个月（9月2日到12月1日）：1,980次点击、3.76万次展示、平均排名6.1。查询词前几名是「课代表立正」（364次点击）、「周楠」及其变体（「周楠 投资人」等，合计一百多次点击）、「yuzheng sun」「问问立正」「孙煜征」；再往下大量是嘉宾的名字（石扬、屠龙博士、梁津晶、Ryo Lu、田渊栋、刘嘉、Reynold Xin……），其中不少有展示、没点击、排名在第7到12位。「superlinear academy」有1,380次展示、11次点击。企业培训有人用整句话来搜（「是否有适合大型企业团队的定制ai培训项目？」），落在企业培训页，排名第3。

## 2026-12-03这一轮

1. 标题和描述：课件网页版、增长书两章、一篇Statsig文章的标题或描述过宽或过短，改成按结果行宽度取（`scripts/search-text.ts`，`tests/search-text.test.ts`）。
2. `llms.txt` 改成构建时生成（见「原则」第6条），补了代表文章、问问立正、项目墙主题、吕白的英文书、各子域名和三张站点地图；改掉了过期的说法（四门课、AIE上海「尚未举办」、两个不一致的成员数）。`ask.lizheng.ai/llms.txt` 是新加的。
3. `/for-agents`：事实改到现状、价格收在一处、版面按五级字号重排，见 [product-guide.md](product-guide.md)。
4. 主页结构化数据和主页看得见的内容对齐（见「首页」）；各页的 `lastModified` 改成正文真正改动的那天，加了 `pnpm page:dates`。
5. `ask.lizheng.ai` 和 `city.lizheng.ai` 补了结构化数据，问问立正不执行脚本时也有标题；四个子域名的首页进了站点地图（见「不在 www 上的页面」）。
6. 没有改的：`robots.txt` 里训练类爬虫不进 `/wall`（有意）；`/wall` 入口页的字数（它是图墙，内容在各自的页面里）；站点地图不加 hreflang；嘉宾页的正文（归嘉宾页自己的那一轮）。


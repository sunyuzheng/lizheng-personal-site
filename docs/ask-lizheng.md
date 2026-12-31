# 问问立正：主页与域名集成

问答和公开资料检索的owner是[ask-lizheng](https://github.com/sunyuzheng/ask-lizheng)，资料owner是[lizheng-open-context](https://github.com/sunyuzheng/lizheng-open-context)。本仓库只负责主页原生组件与Vercel入口，不复制语义索引、模型密钥或回答生成逻辑。本站、Builder、Ops 和数据库怎样配合，每份数据归谁、每条规则在哪执行、出了问题谁会知道，见 ask-lizheng 仓库的 [docs/ARCHITECTURE.md](https://github.com/sunyuzheng/ask-lizheng/blob/main/docs/ARCHITECTURE.md)（2026-10-15 架构体检后更新）；那一页写现在的样子，这一页下面按日期记本站的实现。

2026-10-04当前产品原则：问问立正是公开问答，提问时同意保存和公开使用问题、完整回答与出处，帮助别人、改进回答并用于内容选题。主页与独立页输入旁明确写这一点；App在发送前单独列明实际AI处理方，按钮写「同意AI处理与公开使用」。分享是取得链接和传播的功能。处境原文不保存、不单独公开，完整回答可能引用细节并随问答公开使用；邮箱和登录身份按其核验用途处理。历史v1/v3保留原使用范围。产品owner的当前规则在ask仓库docs/PRODUCT.md和docs/QUERY_RECORDS.md；以下日期段落保留当时实施记录。

当前AI转发对象由Builder负责人核实为DeepSeek（生成）和OpenAI（只做向量匹配；2026-10-15 到 2026-11-22 曾是回答的备用，已删，见下文「回答的备用模型」）；网关只记用量元数据、不留问答正文。本仓库中英文隐私政策按具体请求数据分别披露，不使用未经核实的训练或同等保护保证。2026-10-04正式[Builder数据说明](https://space.ai-builders.com/privacy)已上线，政策据此披露DeepSeek可能保存输入及改进模型、无训练退出机制和未启用零保留，以及传输、访问限制与删除协调。App本机v4同意包含模型、已核实接收方和记录模式；未知回答服务商无法在App确认发送。部署问答后端后，再从其干净提交执行sync:ask-app更新这里实际提供的App页面。

- 主页：超线性学院（这座城）之后独立的问问立正章节（AskLizheng组件；2026-10-12起，此前在文章之后）。2026-10-15起只是入口：两种问法的提问框、框下的提问说明、「别人在问什么」；点「提问」新标签打开 ask.lizheng.ai，在那里发出，回答、分享、次数和验证都只在 ask.lizheng.ai（下文「主页问答区只是入口」，组件说明见 [ASK_LIZHENG_INTEGRATION.md](ASK_LIZHENG_INTEGRATION.md)）。之前主页自己提问：两种问法（想明白，可打开「结合我的处境」；从哪读起）、真实阶段、候选资料片段、核验后的回答和出处、停止与追问、长图和PDF。2026-10-12起这一章压到一屏：介绍只剩两句（「卡住的时候，先来这里问。AI主要依据我写过、讲过的内容回答，每一段都能点回原文。」，「AI回答不是我本人」并进这句，「问答是公开的」由问题框下的说明和旁边的列表来说）；宽屏上问题框在左、「别人在问什么」在右；Open Context收成一行。
- 主页API：POST /api/ask-lizheng/ask（2026-10-15起主页不再调用，ask.lizheng.ai 用同一个函数的 /api/ask）、GET /api/ask-lizheng/meta，POST通过固定目标Edge流式转发到Builder的/api/ask（12秒内没收到Builder的回应就先给页面回话、边等边发心跳，见下文「架构体检」），GET反代到/api/meta。无客户端模型凭证；问答请求不发送浏览器凭证、不缓存。访客提问在转发前另按网络入口计数（每个北京日300次，见ask-lizheng仓库ACCOUNT_QUOTAS.md），防止不保存Cookie的客户端绕过每天3次。超限时同样返回quota_exhausted，另带scope: network，页面据此说明是这个网络的免费次数用完了。
- Founding说明：次数行「如何成为」展开谁是Founding Member、会员得到什么，并链接Stay会员页；额度用完的卡片同样给出会员页链接。名额（前3,000位新年费会员）与价格（$149/¥999）取自会员页与会员事实表，Founding窗口结束或价格变化时改ask仓库`src/main.jsx`的`FoundingInfo`（2026-10-15起主页不再有这一块；之前还要改`AskLizheng.tsx`的foundingWho、foundingGet）。
- 独立页面：ask.lizheng.ai 的根路径是本站 `client/public/ask-app/` 里的页面文件（2026-10-04起，见下一条）；/api/ask 经同一个 Edge 流式转发；`/s/`、`/q/`、`/api/answer-map` 和 `/api/ask-lizheng/*` 由本站的函数处理；其余路径（`vercel.json` 里 ask 这个 host 的最后一条）仍反代 ask-lizheng.ai-builders.space。Vercel托管域名与TLS，Builder托管模型调用、检索与Docker应用。cleanUrls/trailingSlash的现有规范化可能先产生308。
- Builder休眠：Koyeb上的Builder闲置5分钟后深度休眠，唤醒通常几秒，最长约半分钟。2026-10-04起 ask.lizheng.ai 的页面不再从 Builder 取：页面文件放在本站 `client/public/ask-app/`，打开即显示（见下文「ask.lizheng.ai 的页面文件」）；Builder 只回答提问和给 `/api/meta`。页面读 `/api/meta` 最多等一分钟，3秒没回就显示「问答服务正在唤醒，通常十几秒，可以先写问题」，醒来前不能发送。原来的唤醒页（`api/ask-lizheng-page.ts`）已删。主页与独立页读次数1.5秒未回应时显示「正在唤醒问答服务…」，失败后自动重试一次；提问5秒还没连上时说明服务在唤醒。
- 提问说明v4（2026-10-02已定，前后端已实现并宣布）：主页在`/api/meta`宣布`ops_logging.notice: "v4"`时换成v4的说明，请求带`query_log_notice: "v4"`；转发层对v4与v3一样签入匿名visitor。当时的说明是「问答会保存，去掉个人信息后可能公开」，`/api/meta` 带 `context_archive: true`、`public_display: "deidentified"`；现在说明是「讲座上举手提问」那一套（下文「公开问答怎么说」，10-04），处境不保存（`context_archive: false`，10-04），问答原样公开（`public_display: "as_asked"`，下文「公开问答原样公开」，10-05）。完整约定与文案见ask-lizheng仓库`docs/QUERY_RECORDS.md`。
- 个人站writer（`shared/ask-ops-storage.ts`）接受v4开始记录，多带notice_version、has_background，写入同一记录HASH；v3形状不变。处境原文（只给所有者）只在2026-10-04之前保存，之后 `context` 为空。
- 保存说明的写法（2026-10-02）：输入框下一句写匿名与用途（「提问是匿名的。问答会保存下来，用来改进回答；请勿填写私密信息。」），「说明」展开后与v4同样分四段（为什么保存、保存什么、你的隐私、另外），「你的隐私」讲提问匿名、登录只核验身份且不和提问记在一起。不写「不追踪」或「验证后立刻忘掉」：有匿名的访问计数和使用标识，登录状态加密保存12小时。「直到立正手动删除」这类实现细节不写给用户，保存与删除行为不变；两边文案在`AskLizheng.tsx`的noticeV3/noticeV3Parts与ask仓库`src/main.jsx`的OPS_NOTICE/V3_PARTS（2026-10-15起主页只显示v4的说明，noticeV3已删）。
- 别人在问什么（2026-10-02，2026-10-04改为两份固定列表）：主页（中文）和ask.lizheng.ai首页在没有对话时，用Ops里已发布的真实问答替代示例问题。2026-10-04起只有「最近问」「最常问」两个标签，每个人看到的一样（立正决定去掉按浏览器轮换的「没看过」，以便整份缓存、不再每来一个人就查一遍数据库）：页面读一次 `/api/ask-lizheng/discovery/lists`（Ops 的两份列表，各30条，CDN缓存1分钟），`discoveryView`（`client/src/lib/ask-discovery.ts`，ask仓库`src/discovery.js`同一规则，测试在本仓库`tests/ask-discovery-pick.test.ts`）决定显示什么：最近问是真实提问，按提问时间从近到远，主题种子不算；最常问每个主题一条，用点赞最多的问题代表（2026-10-05起；一样多时用最近被问的），按类似提问数、点赞、主题种子先于只问过一次的、发布时间排，卡片下「另外N个类似提问」展开同主题的其他问题（Ops每个主题给最多8条，点赞多的在前，每条也能点赞、点开）。同一个问题换个说法的合并成一张卡（`foldDiscovery`/`sameQuestion`），最近问显示最近问的说法、最常问显示点赞最多的说法（合并进来的说法也在展开的类似提问里），「N次类似提问」是所在主题的提问数加上被归到别的主题的同一个问题（`similarCount`）。主页先显示最近问，标签顺序「最近问」「最常问」（2026-11-10起，立正：默认打开最新问的，不是最常问的，和 ask.lizheng.ai 一起改；2026-10-12 到这天之前先显示最常问）；还没有真实提问、只有主题种子时退回最常问。列表先只露三条，「再看N个问题」在原地展开到八条（焦点移到展开的第一条），这之后才出现「看更多问题 →」到ask.lizheng.ai的同一列表（2026-10-12起主页的文字链接一律用→）（`#recent`/`#frequent`）；切换标签会重新收起（`DISCOVERY_FOLDED`/`DISCOVERY_OPEN`，`AskLizheng.tsx`）；ask.lizheng.ai先显示四条，「看更多问题」展开整份，最后是「看全部问题 ↗」到 www.lizheng.ai/ask。主页上收起的问题只显示问题本身（2026-10-12起，不再显示回答摘要和「另外N个类似提问」，让列表放得进问题框旁边），点开在原地展开完整回答和出处（`detail`，同样缓存1分钟），「另外N个类似提问」也在点开后出现，「问个类似的」只预填输入框；每条右边是点赞（箭头加数字，参考Product Hunt和Reddit；2026-10-05起不用登录、按浏览器计数：`resolveDiscoveryVoter`把访客Cookie换算成点赞专用标识，同一网络每天给同一条最多20次、总共500次；页面马上显示、失败退回，本机记住点过哪些，`likeState`在列表追上前显示自己这票），展开的回答末尾也有同一个赞和「反馈或举报↗」（2026-10-06立正定：不发邮件，统一到社区帖子 superlinear.academy/c/tools/ask-lizheng 下留言；点的时候顺手复制这条问答的公开页链接，留言时贴上），「分享」复制这条问答公开页 `www.lizheng.ai/ask/<public_id>` 的链接，手机还可「发给朋友…」（分享别人的问答不给多问一次；统计标记 `d_share`；2026-10-14起换成分享栏和这条回答自己的网页，见下文「「别人在问什么」打开就能分享」「主站和 ask 用同一个地址」）。数据走`/api/ask-lizheng/discovery/*`，www与ask两个域名各自同源（`api/ask-lizheng-discovery.ts`只接受这两个host，Origin须与host一致）。没有已发布问答时照旧显示示例。问答由Ops自动整理发布（当时每15分钟一轮，v4、无处境、首轮的提问，AI先去掉个人信息；2026-10-05起原样公开、AI判断值不值得公开和归到哪个主题；2026-10-14起只发10-05 00:20 UTC之后问的、有自己网页的提问；2026-10-15起每5分钟一轮，每个回答过的v4提问都发，带处境和接着问的也一样，AI只归主题，见下文「「别人在问什么」全都放」和ask-lizheng-ops的docs/public-discovery.md）。新鲜的卡顶部显示提问时间（Ops给出精确到5分钟的原提问时间，显示成23分钟前、3小时前……，绿色，一小时内前面加一个跳动的小绿点），类似提问数在下面；最常问的卡顶部是深色的「N次类似提问」；类似提问只有1次的主题种子显示灰色「常被问到」；标题旁写「已有N个公开问答」（2026-10-11起；之前是「最近24小时 N 个新问题」，立正觉得显得冷清）：列表接口顺带读公开问答索引，按 www.lizheng.ai/ask 的同一口径给出 `total`，读不到时不显示。会员视频出处的卡片里有「加入 YouTube 频道会员」。隐私政策写明公开时显示大约的提问时间，见ask-lizheng-ops的docs/public-discovery.md「自动整理」。2026-10-15起主页的每一条直接打开它自己的网页，不再原地展开回答、不再有「问个类似的」和主页上的分享栏（下文「主页问答区只是入口」）。
- 转化统计（2026-10-02）：Vercel Web Analytics（Pro，每个事件最多2个属性；UTM报表要Web Analytics Plus，现未开通）。事件都带`surface`（home或ask）：Ask Question（from：typed/example/card/followup，ask页另有clarify）、Ask Discovery Open/Similar/Share（view：recent或frequent，2026-10-04前是visit）、Ask Discovery Sort（sort）、主页的Ask Discovery Expand（view，2026-10-12起：点「再看N个问题」）、Ask Discovery More（view）、ask页的Ask Discovery All（看全部问题）、Ask Discovery Vote（vote）、Ask Founding Info、Ask Verify Start、Ask Verify Result（result）、Ask Membership Click（location：founding_panel/quota_card，ask页另有about）、Ask Source Click（kind：article/video/community/other）、ask页的Ask Community Click（location：rail）。会员链接带`utm_source=ask-lizheng&utm_medium=<位置>`。事件不含提问内容或身份；ask页脚本只在lizheng.ai域名加载。2026-10-15起主页只记Ask Handoff（from：typed/example）和Ask Discovery Open/Sort/Expand/More/Vote，提问在ask页记Ask Question（from：home）。
- 对话：问题和背景发送给Builder处理；问题、完整回答和出处按页面上的说明存档（v3/v4，直到立正删除；处境不保存），每个完整回答存档时就有自己的网页（2026-10-14，见下文「每个回答问完就有网页」）。2026-10-15起主页没有对话，问题交给 ask.lizheng.ai；ask页的「我的提问」存在浏览器本地（ask-lizheng 的 `src/history.js`）。不能由此承诺基础设施供应商从不处理日志。
- 2026-10-01起主页不再有关键词搜索：找原文由「从哪读起」承担，搜索组件已删除。`client/public/search/{zh,en}.json`保留为公开索引，超线性学院新标签页插件（`AI/apps/superlinear-newtab`）从`https://www.lizheng.ai/search/{lang}.json`读取，不能删除或改格式。问答卡片下方是Open Context入口，告诉想自己做的人材料已在GitHub开源。

- 中国大陆的 iPhone App（2026-12-21）：只看原文，见 [ask-originals.md](ask-originals.md)。

本地开发的同源代理默认为http://127.0.0.1:8000，可用ASK_LIZHENG_DEV_TARGET覆盖。先运行问答仓库的服务，再运行本仓库的pnpm dev。pnpm test:ask-lizheng使用独立node环境配置，覆盖SSE客户端与固定目标relay的分块、材料先出现、断线、取消、限额、重定向与错误。

## AI Builders 教材的独立存储

公开资料按原流程同步。课程正文和向量不进任何 Git 仓库、问答快照存储或网站构建目录。部署时单独建立私有 Blob 存储，专用令牌放在服务端 ASK_COURSE_READ_WRITE_TOKEN，不能使用公共地图或问答记录的令牌。

在本仓库运行 `node scripts/stage-ask-course.mjs <仓库外的版本目录> <私有存储ID>` 只做本地检查。核准内容和目标后，用同一命令加 `--approved-sha <审阅值>` 写入不可覆盖的新版本并读回校验。复跑会核对已有对象，清单最后写，不改变线上指向。只向服务端设置 ASK_COURSE_REVISION 与独立派生的 ASK_COURSE_READ_SECRET。正式切换和回滚见问问立正仓库 docs/PAID_COURSE.md。

`POST /api/ask-lizheng-course` 只服务 Builder 启动时的短效签名请求，仅能读取选定版本。问答、追问、分享和运营归档只接收已验证的引用字段，公开页面不可从课程存储取资料。用 `node --test scripts/stage-ask-course.test.mjs` 和 `npm run test:ask-lizheng` 离线核对。

## 发布与核验

候选更新需要按docs/content-system.md的发布规则审阅精确diff、目标和受众。域名绑定的唯一新增记录是Vercel项目prj_1KMe0nebASAOyDyeHziloegiipL7下的ask.lizheng.ai；当前权威NS由实际DNS查询核对为ns1.vercel-dns.com与ns2.vercel-dns.com。此更新不修改apex、www、邮箱或其他子域记录。

先发布已经批准的Builder模型版本并确认/api/meta，然后发布主页main，绑定已经批准的ask域名。核验TLS、默认模型、真实SSE先收到候选资料、完整回答与出处、停止、手机布局、旧搜索和主页其他区块。代理要明确禁用CDN缓存与内容变换。外部rewrite实测曾积累资料片段至完整结果，故问答改为显式流式Function，并验证早资料到达；Node本地测试不能证明Edge兼容。线上Edge不支持Fetch redirect:error，使用manual并拒绝3xx，不转发Location、Cookie或Authorization。模型选择和服务端来源验证仍只由问答owner管理。

2026-09-30候选核验：41项客户端与relay测试、类型检查与构建通过。浏览器已核验本地Grok 4.5完整回答、出处跳转、停止、手机无横向溢出、中英文入口与旧关键词搜索。Vercel受保护预览dpl_7Y88FBJ9KjGaQCrzU8y1MWZcvAPa连接当前生产Builder（仍是grok-4-fast），HTTP 200且no-store,no-transform，初次sources比result提前6.598秒；CLI计时包含认证准备，不能当用户端延迟。Grok 4.5生产调用与ask域名TLS要在批准发布后再核验。

域名基线核验的NS、A、邮件相关记录均通过。旧verify:domain的6项HTTP断言与当前生产页标题/跳转不一致，命令因此未全通过；这发生在Ask发布前，未改写这些旧断言或其他正在维护的域名资料。

## 断线恢复与回答准备摘要（本地候选）

2026-09-30：质量更新已在生产使用Grok4.5 / medium，ask域名TLS与主页入口已验收。新候选在等待时显示基于实际检索材料与判断卡的回答思路、要核对的问题及候选来源；明确尚不是完整结论。模型仍由问答仓库负责，没有额外模型调用。

Builder等待与Edge转发每5秒发送约2KB的标准SSE注释；它用于保活，不伪装新进度。转发完整事件后再插入注释，避免破坏跨分块UTF-8/JSON；未完成事件有512KB界限。转发100秒总期限返回relay_timeout，断流返回upstream_stream_interrupted，客户端110秒结束等待并取消连接。完整结果立即结束读取，停止和所有终止路径清理计时器与上游读取。

断线、超时或模型故障可在原回合明确点击重新生成；内存保留原问题、背景、意图与历史，不自动重试。重新生成不覆盖用户正在写的新草稿。回归51项、类型检查与预览构建通过；本地真实模型已验证提前材料/回答思路与完整结果，断线模拟已验证主页和独立页面的原请求恢复。375像素视口页面无横向溢出，停止后材料保留。本次正式发布仍需精确diff批准。

## 逐段阅读与持续连接反馈（本地候选）

上一轮断线恢复已在fc700134b527f8c8bd732199229fa8712027c111发布，Builder保活填充已调整为16KB。本次在同一原生组件增加partial事件：已完整返回的回答段落先通过问答服务器的来源编号与格式检查，再显示“正在生成的回答”，明确完整回答仍在生成。每次partial替换前一个快照、按编号合并服务器来源，避免重复出处锚点；repairing撤回暂存段落，result替换为最终内容与最终来源。停止或失败不将段落当完整回答，问题与材料留在内存中。

连接提示按实际收到的非空数据更新，并限为每秒最多一次渲染；SSE注释不推进处理阶段、不虚构模型思考。12秒没有数据时提示暂未收到新响应，超过30秒明确可以先打开原文或停止。公开回答思路与原文仍可提前阅读；不读取、存储或展示provider原始reasoning_content。

57项客户端与relay测试、类型检查和构建通过，覆盖partial快照替换、出处合并、修复/最终结果撤回、保活活动节流及既有断线恢复。浏览器真实Flash转型问答已显示提前段落与完整回答，375像素手机布局无水平溢出，15个引用链接均有目标。问答owner继续使用Grok4.5默认；Flash只是已经测试的服务端候选，没有浏览器模型选择器。候选仍待精确diff批准，批准后需核验正式Builder→Edge→浏览器流式链路。

本地合成慢流在33秒仍展示连接状态、已有段落与长等待提示；停止后原问题与材料保留，未完成段落隐藏。手动重试保持同一回合；修复时撤回段落，完整结果替换，没有自动重试。模拟不连接模型，仅作为交互边界验证。

## 私人Ops与问答归档候选

用户要求提问和回答都存档。新v3保存提示对应问题、完整已核验回答、所用来源快照及匿名会话统计，持续至立正手动删除；旧v1仍30天自动过期。最小新增仅包括保存提示与签名标识、服务端归档、私人Ops，不改变模型、Logto、额度及最新主页/会员说明。详见[Ops说明](ask-ops.md)。

## iPhone App

问问立正iPhone App（ask-lizheng-ios仓库）显示ask.lizheng.ai，User-Agent带`AskLizhengApp/<版本>`。2026-10-03为上架App Store：App里的验证页只给邮箱验证码，不给「使用超线性学院账号登录」，因为学院登录页带注册入口，而苹果要求允许注册的App也能在App里删除账号；邮箱验证码不建账号。隐私政策在`/ask/privacy`，帮助与联系在`/ask/support`（`client/public/ask/`下的静态页，中英文），App Store的隐私政策与支持网址指向这两页。数据用途改变时，两页、ask页面的「说明」和App的隐私声明要一起改；输入框下那句、「说明」里的「这里是公开问答」、处境和分享的说明以及隐私政策开头那段，只在 ask-lizheng 的 `src/public-qa.js` 改（见下面「公开问答怎么说」）。

## 安卓 App（2026-10-06）

问问立正安卓App（ask-lizheng-android仓库）和iPhone App一样显示ask.lizheng.ai，User-Agent带`AskLizhengApp/<版本>`，所以页面在App里同样不显示会员购买链接、第一次提问前单独征求AI同意、验证页只给邮箱验证码。立正定的分发方式：Google Play用学院的开发者账号上架；中国大陆直接下载，安装包放在本仓库`client/public/ask/android/`，下载页是`/ask/android`（版本、大小、签名证书指纹；在微信里打开时提示改用浏览器）。两边用同一把签名密钥，手机可以在两种安装方式之间直接覆盖更新。

发新版：在安卓仓库跑`scripts/release.sh`，把新的安装包改名成`ask-lizheng.apk`覆盖`client/public/ask/android/`里的那份（网址不带版本号，ask页和下载页都链它；旧的带版本号网址由`vercel.json`转到它），再改下载页里的版本、大小和日期。Google Play 2026-10-07上架：https://play.google.com/store/apps/details?id=ai.lizheng.ask 。隐私政策和帮助页写明了安卓App：保存图片进相册、下载PDF进「下载」，不读其他文件。

## 回答排版（2026-10-03）

主页问答区和 ask.lizheng.ai 用同一套段落标签：「AI综合」是默认，不标；只标「材料里的观点」和「AI推演」，提问带了处境时显示「结合你的处境」。正文已有角标的段落不再重复出处行；「边界」里提到的 S 编号显示成角标；摘要用衬线字体。导出长图（`client/src/lib/ask-share.js`）同步。回答写法的规则在 ask-lizheng 仓库的 `server/answers.py`。

## 使用统计（2026-10-03）

用户想知道用户时长、滚动深度、留存、多少人看「别人在问什么」，并问去哪里看。Vercel Analytics 只有访问量、来源、设备和按钮点击次数，没有停留时间、滚动和回访，所以另做了一份自己的匿名统计，在私人Ops（https://www.lizheng.ai/ops/ask-lizheng ）的「使用情况」里看；流量来源、国家、设备和按钮点击次数照旧看 Vercel 项目的 Analytics。

- 页面：主页问答区（`client/src/lib/ask-usage.ts`，surface `home`）、ask.lizheng.ai（ask 仓库 `src/usage.js`，`ask`，App 里是 `app`）。每次打开页面先发一次（普通请求，好让 Cookie 留下），之后页面隐藏或关闭时用 beacon 补发新增部分。阅读时间只算页面在前台、30秒内有操作的时间。每个记号一次打开只发一次：阅读满10秒/30秒/1分钟/3分钟/10分钟（`t10`…`t600`）、滚过25%/50%/75%/到底（`s25`…`s100`）、看到主页问答区（`h_seen`）、「别人在问什么」显示/看到/点开/问个类似的/看更多（`d_shown` `d_seen` `d_open` `d_similar` `d_more`）、提问、得到回答、点开出处、保存图片或PDF。
- 服务端：`POST /api/ask-lizheng/usage`（两个域名各自同源，`api/ask-lizheng-usage.ts` → `shared/ask-usage.ts`），只收这五个字段，记号有白名单；爬虫、预览和无头浏览器不算；同一网络每天最多600次；`ASK_USAGE_ENABLED=false` 可以关掉。浏览器用主站已有的匿名 Cookie（`__Secure-ask-guest`，30天），存进统计的是另一种用途的加密摘要；`__Secure-ask-first` 记第一次来的日期（400天），用来算回访。
- 存储：Upstash 里 `ask-ops:{v3}:usage:` 下按天的计数（`day:<日>`，每个入口和合计）、HyperLogLog 去重的浏览器数（每天、每个入口、几个漏斗记号、按第一次来那天分组的回访），按天的键400天后过期；`total` 和全部时间的去重数不过期。Ops 的 `shared/usage-store.ts` 读这些键。
- 隐私政策的「访问统计」写明了这些（停留、滚动、看到和点开「别人在问什么」、回访，按天合计，不含提问内容）。
- 主页（2026-10-04）：每一章出现在屏幕上时记一次（2026-10-12起页面顺序是 `c_city` 这座城、问问立正 `h_seen`、`c_talks` 对话、`c_works` 书（键名沿用，此前是代表作）、`c_calls` 公开判断、`c_writing` 文章、`c_join` 加入；比较2026-10-12前后时注意：章节前移，到达率会自然上升），Ops 面板的「主页读到哪一章」按主页打开次数算比例。主页上点了哪个链接记成 Vercel Analytics 事件「Home Link」：`section` 是链接所在章节的 id（没有 id 的数字与评价、现场照片、结尾邀请用类名 proof、scenes、invite；页头页脚是 header/footer），`to` 是去向（本站页面去掉语言前缀如 `/guests`，页内锚点如 `#join`，外站是域名加第一段路径，如 `superlinear.academy/` 是免费加入、`superlinear.academy/c` 是帖子）。问问立正区里的链接不重复记，它有自己的「Ask …」事件。代码在 `client/src/pages/Home.tsx`（`useHomeCounts`）和 `client/src/lib/link-target.ts`。

## 设计（2026-10-03）

Cursor 的设计负责人 Ryo Lu 说问问立正「有点太AI了」，用户要求重新设计：读起来舒服、有重点；bold、优雅、不busy；该用品牌色的地方用。ask.lizheng.ai 先改（ask 仓库 docs/PRODUCT.md 同日一条），主页问答区跟着改成同一套：章节标题像其他章节一样靠左；问题框是一张奶白卡片，页面上唯一实心的绿色按钮写「提问」；「别人在问什么」左边是标题和「最近问 ↗ · 最常问 ↗ · 没看过」，右边是细线分开的问题列表，不再有卡片和图标；回答像一篇文章（问题用大号宋体加一条黑线、摘要放大、引用是贴着字的绿色上标、出处是编号注释、操作只是文字按钮）。主页上「最近问」「最常问」打开 ask.lizheng.ai 对应的全部问题（`#recent`、`#frequent`），「没看过」就是这里显示的这一批。Open Context 收成章节末尾的一行。

## 公开问答页与搜索（2026-10-04）

用户说问问立正也可以做SEO，尤其是那些提问和回答。「别人在问什么」里公开的每一条问答，现在在 www.lizheng.ai 有自己的网页，服务端渲染，问题、回答和出处都在第一份HTML里，搜索引擎和AI搜索不用执行JavaScript就能读到：

- `/ask/<public_id>`：一条问答。标题是问题，描述是摘要；顶部森林绿上是话题、提问日期和「N次类似提问」，正文和 ask.lizheng.ai 的回答排法一样（摘要放大、绿色角标、「材料里的观点」「AI推演」、边界说明、编号出处），页尾是「问类似的问题」、几条「也可以接着问」（带着问题打开 ask.lizheng.ai，`?q=` 只填进输入框，不会发送）和「别人还问了」。出处只显示标题、类型、日期和引用理由，不放字幕摘录；会员视频和会员帖子标「会员」。
- `/ask`：所有公开问题，一个问题一行，最新提问在前。2026-10-15起只列最近几天的（凑满一百条为止，最多一周），下面「按日期」列出每一天；`/ask/<日期>` 是那一天的全部问题（`noindex, follow`，给人和爬虫找问题用），页尾链到前一天、后一天。见下文「十万、百万条」。
- `/ask/sitemap.xml`：`/ask` 和每条可收录的问答，`lastmod` 是它最后修改的日期；`robots.txt` 里写了这份 sitemap。2026-10-15起它是网站地图的索引，每天一份 `/ask/sitemap/<日期>.xml`（那天问的问题；最新那天的也列 `/ask`）。
- 代码：`shared/ask-public-page.ts`（数据校验、收录规则和页面）、`api/ask-lizheng-public.ts`（当时从 Ops 的 `index` 一次读出全部公开问题，暖着的函数留5分钟；2026-10-15起每页只读它要的几份文件；`vercel.json` 只在 www 上把这些地址交给它）、`client/public/ask/page.js`（不阻塞首屏地加载衬线字体，并把页面上点了哪个链接记成 Vercel Analytics 事件「Ask Page Link」）。字体走 `/fonts/serif.css`，构建时由 `scripts/prerender-guests.ts` 指向当次构建的字体文件。

收录规则：只收录一个问题的第一种问法（同一问题换个说法问的，网页保留，但告诉搜索引擎不要收录，判断方法和主页折叠相同，在 `shared/ask-question-shape.ts`；2026-10-15起由 Ops 写文件时判断，在后来的问法上记 `duplicate_of`，同一主题最早的一千个里找）；回答要完整、有出处、正文至少200字。不是每次被问都新造一页：页面只来自已经去掉个人信息、经提问人同意公开的问答，撤下的问答网页返回404。CDN 缓存10分钟，所以撤下后网页大约十分钟内失效，搜索引擎下次抓取时移除；急需从 Google 搜索结果里拿掉，用 Search Console 的删除工具。隐私政策的「提问和回答」和「保存多久」已写明这些。

这和 `docs/seo-geo.md` 「不为GEO批量生成文章」的原则不冲突：这些页面不是为搜索写的，是已经公开给人看的问答换了一个能被找到的地址；数量随真实提问增长，质量不够的不收录。

## ask.lizheng.ai 的页面文件（2026-10-04）

用户提出：「别人在问什么」不用等 Builder 启动就该能看。Builder 闲置后休眠，原来 ask.lizheng.ai 的页面本身也从 Builder 取，所以休眠时人人先等十几秒唤醒页；其实页面只是静态文件，问题列表来自 Ops（经本站），都不需要 Builder。现在：

- 页面文件放在本站 `client/public/ask-app/`（`index.html`、脚本和样式，`version.json` 记着来自 ask-lizheng 的哪个提交）。`vercel.json`：ask.lizheng.ai 的 `/` 给 `/ask-app`，`/ask-app/assets/` 下的脚本样式是本站文件，标题字体（`noto-serif-sc-*.woff2`）用本站构建出的同一批文件；ask.lizheng.ai 的 `/robots.txt` 指向公开问答的 sitemap；www 上打开 `/ask-app` 跳到 ask.lizheng.ai。其他路径（`/api/meta` 等）照旧给 Builder。
- 页面一打开就显示，问题列表随即出现；读 `/api/meta`（Builder）最多等一分钟，3秒没回就说「问答服务正在唤醒，通常十几秒，可以先写问题」，醒来前不能发送。主页问答区同样。
- 改了 ask-lizheng 的前端（`src/`、`index.html`）：在 ask-lizheng 提交并推到 main，然后在本仓库 `pnpm sync:ask-app [ask-lizheng 路径]`（默认 `/Users/sunyuzheng/Desktop/AI/apps/ask-lizheng`），提交，按主站流程上线。不用再为纯前端改动部署 Builder。改了后端才部署 Builder。脚本要求 ask-lizheng 没有未提交的改动、两边 `@fontsource/noto-serif-sc` 版本相同，并把上一版的文件多留一次，给更新前刚打开的页面用。它同时把 ask-lizheng 的 `src/public-qa.js` 拷成 `shared/ask-public-qa.js`，并在 `version.json` 里记下哈希。
- 守护：`tests/ask-app-files.test.ts` 查页面引用的文件都在；构建时 `scripts/prerender-guests.ts` 查页面要的每个字体本站都有，缺了构建失败。

## 首屏标题（2026-10-04）

ask.lizheng.ai 首屏改为「卡住的时候，问问立正。」，下面一句「六年、四百多期视频（一半是会员视频）、两百多篇文章。AI从里面找出和你的问题相关的部分，整理成回答，每段都标明出处。」（数字依据和取舍见 ask-lizheng 仓库 docs/PRODUCT.md 同日一条）。主页问答区的介绍和公开问答页页尾跟着改成同一说法。App Store 上的介绍还是旧说法，下次更新 App 时再改。

## 《真本事》课程进入材料库（2026-10-04）

用户授权把《真本事》会员课程23节视频课的文字稿补进 Open Context（`course-lesson`），问问立正重建了语义索引。出处上标「会员课程」（主页问答区、ask.lizheng.ai、公开问答页一致），说明文字稿已公开、课程视频需超线性学院会员。首屏、主页问答区和公开问答页的介绍加上「《真本事》整门课」。

## 分享这条回答（2026-10-04）

用户要求每个提问和回答都能成为一个可以分享的单独页面，比图片和PDF轻，也能把人引来提问；分享就多一次提问机会，鼓励分享。用户在开发中定的规则：链接带日期，用一个和问题相关的英文词而不是随机码（`ask.lizheng.ai/s/2026-10-04/ai-work-value`，同一天撞词加 -2、-3）；能分享的就给搜索引擎，不给的就不分享；分享不是同意（提问时已同意保存和使用），只是一个功能，所以链接一直有效，提问者不能撤回；「保存图片」「下载PDF」收进「分享这条回答」；「结合我的处境」里填的内容不保存，并在界面上写明；奖励不提微信。

- 流程：Builder 在 v4 的完整回答里附 `share: {record_id, word, proof}`（proof 是 `HMAC-SHA256(ASK_QUOTA_STORE_SECRET, "ask-share:v1:<record_id>:<word>")`，word 来自模型的 `slug`，见 ask-lizheng 仓库 docs/QUERY_RECORDS.md）。页面点「分享这条回答」展开：一句话说清分享页显示什么，「复制分享链接」「保存图片」「下载PDF」。复制分享链接时 `POST /api/ask-lizheng/share`（www 和 ask 各自同源，`api/ask-lizheng-share.ts` → `shared/ask-share-link.ts`），返回链接并复制；手机上还有「发给朋友…」。没有 `share` 的回答（v3、旧服务器）只有图片和PDF。
- 存储（固定 Lua，`{v3}` 同一个 hash tag）：记录 HASH 加 `share_slug`、`shared_at`；`ask-ops:{v3}:share:<day>:<slug>` 指向记录 id，永久留给这条记录（记录删除后也不让给别的问题）；`ask-ops:{v3}:shares` 有序集合给站点地图用。只有 answered 的 v4 记录、还在、没有删除墓碑，才能分享；同一条再分享还是原地址。
- 分享页：`vercel.json` 把 ask.lizheng.ai 的 `/s/<day>/<slug>` 交给同一个函数，`shared/ask-share-page.ts` 按公开问答页的样式渲染问题、摘要、段落、边界、出处（不放字幕摘录）、页尾「去问问立正」和「也可以接着问」；用到处境的回答，推演段落标「结合提问者的处境」。每次实时读记录，`Cache-Control: no-store`，立正在 Ops 删除记录后立刻 404（「这个分享不在了」）。日期是记录自己的 `day`，日期或词对不上都打不开。www 上的 `/s/*` 308 到 ask；ask 上其他 `/s/*` 都给 404 页，不落到 Builder。
- 搜索：每个分享页都 `index, follow`，带和公开问答页一样的结构化数据；站点地图 `ask.lizheng.ai/s/sitemap.xml` 列出全部，ask 的 robots.txt 已写。
- 预览卡片：og:title 是问题，og:description 是摘要开头，og:image 是 `/og/ask-share.jpg`（1200×630，森林绿底、印章、「卡住的时候，问问立正。」，文字都在正中的正方形里，被裁成方图也完整），`itemprop` 的 image 是 `/og/ask-share-square.jpg`（印章方图，给微信缩略图）。微信不接公众号 JS-SDK 时，卡片取什么由微信决定，标题和描述一定对。
- 字体与脚本：分享页在 ask 域名上，只认 vercel.json 指定的路径。`/s/fonts.css` 由构建时的 `scripts/prerender-guests.ts` 写出，引用 ask-app 当前版本的标题字体样式；`/s/page.js` 加载字体，并把点击记为 Vercel 事件「Ask Page Link」（page 是 share）。
- 分享奖励：「分享这条回答，今天多问一次」。次数账本的主体本来就是本站 `resolveIdentity` 算的（Builder 只取 sha256），所以奖励由本站直接改账本键 `ask-quota:v1:{sha256(subject)}:<北京日>:used`：固定 Lua，当天 used 大于0才减1，同时写 `…:share-bonus` 标记（和账本一起过期），每天一次；不经过 quota-storage 的命令校验，也不碰它。Founding 不给；User-Agent 带 MicroMessenger 或 AskLizhengApp/ 不给，页面在这两处也不显示。session 多返回 `share_bonus`（今天分享还能不能多问一次），次数用完时次数行下面多一行「分享上面的回答，今天多问一次」。
- 处境不保存：Builder 的 `/api/meta` 里 `context_archive` 为 false，v4 开始记录的 `context` 为空。主页问答区和 ask 页对 v4 同时接受 true 和 false；false 时处境输入框下面用深色字写「这里填的内容只用来生成这次回答，我们不保存。」，「说明」里的「你的隐私」同样改写；隐私政策「结合我的处境」一条已改。
- 统计：usage 的 day 和 total 哈希里 `<入口>:share`、`all:share`（每条第一次分享）、`<入口>:share_bonus`、`all:share_bonus`、`all:share_view`（分享页被真人打开，不算爬虫和链接预览），私人 Ops「使用情况」的「分享」一栏读这些数；不记分享了什么。Vercel 事件「Ask Share」（surface 和 action：open、link、bonus、send）。
- 上线顺序：本站先上（页面先接受 `context_archive` 为 false），再上 Builder（开始附 `share`、不再保存处境），最后 Ops。反过来的话，旧页面看到 false 会暂停提问。测试：`tests/ask-share.test.ts`，`tests/test_ask_share_lua.py`（和真实的记录写入脚本、额度脚本一起跑）。

## 数据库升级提醒（2026-10-04）

问问立正、Ops 和分享都用 Vercel Storage 里的 Upstash 库 `ask-lizheng-kv`（原名 upstash-kv-byzantium-school；Fixed 250MB）。10-04 立正要求打开 Auto Upgrade（在 Upstash 控制台的库 Settings 里开，Vercel 的配置窗口里那个开关是锁住的），并且升级时要通知他。`api/ask-lizheng-db-watch.ts` 由 Vercel Cron 每天调一次（`vercel.json` 的 `crons`；原来 01:00 UTC，2026-10-15起 04:00 UTC，排在 Ops 当天的备份之后（那时 03:17，同日晚起从 UTC 0 点开始分段写），同时做每日体检，见下文「架构体检」）：读 `INFO memory` 的 `maxmemory`（套餐上限），和上次记在 `ask:watch:v1:db` 的不同就用邮箱验证码那把 Resend 密钥从 `立正 <podcast@notify.lizheng.ai>` 发信到 sunyuzheng@gmail.com；第一次运行发一封「提醒已开启」。项目设了 `CRON_SECRET` 时只有 Cron 能调；没设时谁调都只在套餐变化时发信。`used_memory` 和控制台的数据大小对不上（10-04 是 0.3MB 对 4–7MB），所以不用它判断快满了。同一天 Coffee Pass 换成自己的按量付费库 `stay-coffee-pass-kv`，不再和问问立正共用。

## 公开问答怎么说（2026-10-04）

立正想用一个比方让大家直观理解这个场域。定为「在讲座上举手提问」：问答会公开，像讲座有录像、放到网上、搜得到；不记名，我们不知道是谁问的；「结合我的处境」像递给台上的一张纸条，只用来回答、不保存，但回答可能提到纸条上的内容；做法是只写愿意当众说的话。输入框下写「这里像在讲座上举手提问：问答会公开，但不记名。只写愿意当众说的话。」（立正同意不再写「提问表示同意」）。

这些话只有一份：ask-lizheng 的 `src/public-qa.js`。`pnpm sync:ask-app` 把它拷成本仓库的 `shared/ask-public-qa.js`（类型在 `shared/ask-public-qa.d.ts`），主页问答区的提示、「说明」、处境和分享面板都从它取（主页用「我」，ask页面用「立正」）。`tests/ask-public-qa.test.ts` 检查拷贝和 `version.json` 记的哈希一致（不能在这里手改），并检查隐私政策中英文开头那段和它的 `policy` 一字不差。改措辞：在 ask-lizheng 改、提交、推 main，再在这里同步；要改隐私政策开头，同时改这页。App 第一次提问前的同意页（ask-lizheng `AppConsent`）不在这份文件里，改它要顾及苹果审核。

## 看的东西写成文件（2026-10-04）

立正看了整体架构后决定：大家看的东西在写的时候就生成好，看的时候不再去查数据库，这样数据库或后台出事时，「别人在问什么」、公开问答页和分享页照常能看（ask-lizheng 的 `docs/ARCHITECTURE.md`）。两个站都读一个私有的 Vercel Blob 存储，用它自己的令牌 `ASK_FILES_BLOB_TOKEN`（本项目原有的 `BLOB_READ_WRITE_TOKEN` 是社区地图的公开存储，不混用）：

- `public/`：Ops 在公开问答变化时写列表、索引和每条回答（2026-10-15起不再写一份全部问题的索引，改成每个主题、每一天各一份和一份日期列表，见下文「十万、百万条」），每次完整导出后写心跳 `public/state.json`（ask-lizheng-ops 的 docs/public-discovery.md「公开内容写成文件」）。本站 `shared/ask-public-files.ts` 的 `publicJson`：心跳三分钟内就用文件，文件里没有的问题就是已撤下（404）；心跳过期就问 Ops；Ops 也答不上来才拿最后一份文件顶上。所以导出一直失败也不会让撤下的问答留着。`/api/ask-lizheng/discovery/lists`、`detail` 和 `/ask` 的页面都走它；旧的分页列表照旧问 Ops。CDN 缓存不变（列表1分钟、问答页10分钟）。
- `share/<day>/<slug>.json`：分享时本站顺手写一份回答的副本（没配令牌就不写）。分享页照旧实时读记录（删除立刻生效、真人打开要计数），只在数据库答不上来时用副本；数据库说已经没有了，就不用副本。Ops 删除记录前先删副本，删不掉就不删记录。这个功能上线前分享过的页面没有副本，要等再被分享一次。
- 隐私政策「保存多久」加了一句：每天另存一份备份，留30天，删除的问答在之前的备份里最多再留30天（备份在 Ops，见它的 docs/backup.md）。
- 旧回答里的内部出处编号：2026-10-04 之前有些回答在正文里写了「S1 说得更直接」这类内部编号（Builder 之后改成只在引用标记 [S1] 里出现）。主站送出回答时（`/api/ask-lizheng/discovery/detail`、`/ask/<id>` 页面、分享页）把这类编号读成读者看到的「出处1」（`shared/ask-source-labels.ts`，只换这条回答自己的出处编号，不动引用标记和原文摘录），所以不用改已经公开的数据。
- 看实际读的是哪里：列表、回答和 `/ask` 页面的响应头 `X-Ask-Public-Source` 是 `files`（文件）、`ops`（问了 Ops）或 `last-files`（Ops 答不上来，用了最后一份文件）。
- 测试：`tests/ask-public-files.test.ts`（什么时候信文件、什么时候问 Ops）、`tests/ask-share-copy.test.ts`（副本只在数据库答不上来时顶上）。

## 会员核验少查 Circle、《真本事》页的聊天下线（2026-10-05）

10-05 看服务用量时发现两件事，立正说「要处理的处理掉」「会员核验我们自己想办法」「/zbs可以下线了，这个可以完全取代」。

- 会员核验：以前每次登录都向 Circle 管理接口查一次，登录后每15分钟再查一次，没有上限；这个接口按月有额度，和学院其他工具共用（规则见 `docs/community-graph.md` 引的 circle-data-analytics 文档）。现在 `foundingStatus`（`shared/ask-access.ts`）先看上次查到的结果：用邮箱的加密摘要记30天（键 `ask:member:v1:<摘要>`，值只有是否 Founding 和时间），是 Founding 的一周内不再查，不是的一天内不再查（登录时一小时，刚加入的人再登录一次就能认出来）；登录后的会话每小时看一次这个结果。每个自然月（UTC）最多真正查 `CIRCLE_MONTHLY_LIMIT` = 1,000 次（计数键 `ask:member:v1:circle:<YYYY-MM>`），用完或 Circle 查不了时沿用上次结果；从没查过的人超额时按普通身份，Circle 出错时登录照旧报错。每天的数据库检查（`api/ask-lizheng-db-watch.ts`）在用到八成时给立正发一封邮件，每月最多一封。隐私政策「保存多久」加了「Founding身份的核验结果最多保存30天」。测试：`tests/ask-access.test.ts`「asking Circle rarely」、`tests/ask-db-watch.test.ts`「the member-check count」。
- `/zbs`：书页保留（购买入口、目录、推荐语都在），原来调用 Anthropic 的聊天（`api/chat.ts`）删除，那一块换成问问立正的入口，用 ask.lizheng.ai 和主页已有的话；开源的《真本事》Skill 那块留着。`ANTHROPIC_API_KEY` 不再需要。

## 公开问答原样公开（2026-10-05）

立正：「自动去个人信息这一步删掉吧，没必要了。」此后「别人在问什么」和公开问答页原样展示问题和完整回答，AI 只判断值不值得公开、归到主题（ask-lizheng `/api/curate` 的 `v: 2`，Ops 按提问时间决定用哪一版；之前问的人看到的是「去掉个人信息后公开」，仍按原来的方式改写）。`/api/meta` 的 `public_display` 改成 `as_asked`，本站主页问答区两种都认。改了的说法：主页问答区说明「真实的提问和回答，由AI挑选后原样展示。」、`/ask` 页的描述和导语、隐私政策三处（公开问答与同意、保存什么、DeepSeek 那条）和英文对应句、App 支持页「别人在问什么是什么」、两个 robots.txt 的注释；ask.lizheng.ai 的说明和同意框随 `pnpm sync:ask-app` 进来。

## 回答写完就有网页，分享页和主页问答区的地图（2026-10-13）

立正：分享页没有 ask 页好看；可以「别人问了以后就直接生成」分享链接，把分享页做得更简单清晰，也可以给二维码，让大家更愿意分享。又说 ask 首屏右边不平衡，主页也加上回答地图。

- **自动建链接**：v4 的普通回答一到，页面就带 `auto: true` 调 `POST /api/ask-lizheng/share`（不给奖励），回答下面直接显示网址。`shareRequest` 接受有无 `auto` 两种请求（旧页面不带）。`auto` 建的不算分享：`createShare` 的计数开关为 0；之后用户复制、发送或打开二维码时，页面再带 `auto: false` 调一次（一条回答一次），地址已在（`SHARED`），由接口用 `countShare` 记 `<入口>:share`、`all:share`，奖励也在这次领。新地址直接带 `auto: false` 建的（带处境的回答、自动建失败的）照旧在建的时候记。带「结合我的处境」的回答不自动建，点了才建。
- **搜索**：按「能分享的就给搜索引擎」，自动建的分享页同样进 `ask.lizheng.ai/s/sitemap.xml`、`index, follow`。
- **分享页**（`shared/ask-share-page.ts`）：问题下面「复制链接」「二维码」（能分享的手机多「发给朋友」，微信里改成提示点右上角）；结论下面是回答地图，编号点了跳到下面对应出处；结尾「把这一页发给需要的人」带网址和同样的按钮；二维码在服务器上画成 SVG（`qrcode-generator`），点了在弹窗里看。脚本是 `client/public/s/share.js`（ES 模块）和同步来的 `client/public/s/answer-map.js`；地图数据读 ask 域名的 `/api/answer-map`。`vercel.json` 的 `/s/` 静态路由加了这两个文件。实心绿只留给「去问问立正」。
- **主页问答区**（`AskLizheng.tsx`、`AnswerMap.tsx`）：回答进行中在进度下面画地图，完成后放在一句话结论下面，编号点了滚到对应出处卡片；分享栏同 ask 页。地图数据走 `/api/ask-lizheng/answer-map`，ask 域名的 `/api/answer-map` 也是，都交给本站函数 `api/ask-lizheng-answer-map.ts`（排在转给 Builder 的兜底路由前面）：它去 Builder 取，回一小时的边缘缓存、过期后先给旧的再刷新，问答服务睡着时地图也能马上画出来。直接把请求转给 Builder 时 Vercel 不缓存它的回答（上线当天试过，每次都没命中），所以要经这个函数。保存的图片底部二维码指向这条回答的网页（`client/src/lib/ask-share.js` 和 ask-lizheng 的 `src/share.js` 一起改）。
- **同步**：`pnpm sync:ask-app` 另外把 ask-lizheng 的 `src/answer-map.js` 拷成 `shared/ask-answer-map.js`（主页用，类型在 `shared/ask-answer-map.d.ts`）和 `client/public/s/answer-map.js`（分享页用），`version.json` 记 `answer_map_sha256`，`tests/ask-public-qa.test.ts` 防手改。

## 分享页就是 ask.lizheng.ai 本身（2026-10-13）

立正：问完就进入这个问题的子页面，打开链接看到的就是自己看到的东西。所以分享页不再单独排版：

- `renderSharePage`（`shared/ask-share-page.ts`）用同步来的 ask 页面（`shared/ask-app-shell.js`，`pnpm sync:ask-app` 从 ask-lizheng 构建的 index.html 生成，`version.json` 记 `app_shell_sha256`）：换上这条问答的标题、描述、canonical、`index, follow`、预览卡片和结构化数据，把问答放进 `<script type="application/json" id="ask-shared">`（去掉字幕摘录），`#root` 里先放同一条问答的文字，用 ask 页面自己的类名排（搜索引擎、链接预览、不跑脚本的读者读这一份；页面接管时不跳）。页面脚本读到 `#ask-shared` 就把它当成对话打开，可以接着问。
- ask 页面在回答的网页建好后把地址栏换成它（`history.replaceState`），刷新就进这个分享页。主页问答区在 www，不换地址。
- 安全策略多了 `font-src data:`：ask 页面的样式里内嵌了几小段标题字体。
- 原来分享页专用的 `client/public/s/share.js` 和 `/s/answer-map.js` 删掉了；`/s/page.js`、`/s/fonts.css` 只剩「这个分享不在了」页面在用。
- 统计：读分享页照旧由本函数记 `all:share_view`；ask 页面在分享页上不开始自己的使用统计，读者提问后才算。

## 地图进图片和PDF，编号打开原材料（2026-10-13）

立正：保存的图片和PDF要有这张图（「还挺亮眼的」），图上的点要能「点开到原始材料（最好是视频或帖子）的地方」，展开「别人在问什么」也要有图（「让人想分享」）。

- **编号打开原材料**：地图代码（同步来的 `shared/ask-answer-map.js`）点编号时在新标签页打开出处的原文链接（`openableUrl`，只开 https），再调 `onOpen`；主页问答区在 `AskLizheng.tsx` 的 `openedMapSource` 里记 `markUsage("source")` 和 `Ask Source Click`，和点出处链接一样。原来的「滚到下面对应的出处卡片」保留。
- **保存图片和PDF**（`client/src/lib/ask-share.js`，和 ask-lizheng 的 `src/share.js` 一起改）：结论下面用 `paintAnswerMap` 画一帧静态地图；PDF 里每个编号和它的灯是链接（`links` 随行带进 `renderPages`），图下中英文各一句说明。地图数据读不到时不画，导出照旧。
- **「别人在问什么」展开的回答**：结论下面加 `AnswerMapPanel`（`cardMapTurn` 把公开回答转成地图要的样子，按回答缓存在 WeakMap 里），编号沿用公开回答的编号。
- 地图说明文字原来被 `.lz-ask-answer p` 的墨色盖住（深绿底上看不清，主页回答里的地图也是），`home.css` 里说明各行的选择器前加了 `.lz-map`。
## 时间长卷；会员内容金色；展开问题不跳位置（2026-10-13）

立正觉得地图（斜看的光点圆盘）和 city.lizheng.ai 太像，看了几种样稿后定了「时间长卷」：八个主题各一行，每份材料一道细线画在它发表的那天，问题在右端，引用的材料亮起并连过去（ask-lizheng `docs/PRODUCT.md`「时间长卷：地图改成一条时间线」）。又要会员内容打金标、地图编号也是金色，并录屏指出「别人在问什么」展开第二条时屏幕落到它的结尾。

- **地图**：代码仍由 `pnpm sync:ask-app` 拷来（`shared/ask-answer-map.js`），接口不变，多了 `words`（右端问题的名字和悬停提示的词）。`AnswerMap.tsx` 的 `own` 区分自己的问题（「你的问题」/Your question）和「别人在问什么」里别人的（「这个问题」）；图下一句带引用材料的年份跨度，图例只剩一句「每一道细线是一份材料：按主题分行，越往右越新」。`home.css` 里地图底色改成从左到右变亮的森林绿，去掉了形式颜色的图例。保存的图片和PDF（`client/src/lib/ask-share.js`）同样改了说明和底色。数据多了每份材料的发表日期 `d`（ask-lizheng 的 `build_answer_map.py`）；边缘缓存里还是旧数据时按旧半径推算，最多差一个月左右。
- **金标**：`isMembersOnly`（`source_visibility=members-only`）的出处，编号、正文角标、段落下的出处编号都是金色（`--lz-member-ink`），标签是金底的「会员视频」「会员课程」「会员帖子」「会员区回复」（`.lz-ask-member-badge.tag`）；社区会员区的写「原帖在超线性学院会员区，打开需要会员」。「发言：立正」这类归属标签改成普通灰字（`.lz-ask-attribution`），不再用金色。
- **展开问题**：`toggleCard` 记下点的那条标题在屏幕上的位置，展开后（`useLayoutEffect`）把页面挪回去，上面那条收起也不跳。ask 页同样修了。

## 「别人在问什么」打开就能分享（2026-10-14）

立正：「这里打开之后最好也有办法分享」。主页问答区展开一条，地图下面就是和自己提问时一样的 `ShareBar`（`cardShare` 给出这条问答公开页 `discoveryPage(id)` 的网址）：复制链接、二维码、发给朋友、保存图片、下载PDF；底部的「分享」按钮和 `SharePanel` 去掉了。导出走同一个 `deliver`，`exportCard` 传 `other: true`，图片和PDF的问题上方写「有人问」（`client/src/lib/ask-share.js` 的 `L.asked`），日期用提问那天。统计仍是 `Ask Discovery Share`，多了 `action`（copy、send、qr、png、pdf）。公开页网址显示成编号前8位（`shareDisplay`，复制的是完整网址）。ask 页同样改了（ask-lizheng `docs/PRODUCT.md` 同名一节）。

**分享链接打开就是问问立正**：立正又说「链接页面也改成问问立正的样子」。分享栏的链接改成 `ask.lizheng.ai/q/<编号>`（`discoveryLink`，ask-lizheng 的 `discovery.js` 同名），`vercel.json` 把它交给 `api/ask-lizheng-share.ts` 的 `public` 路由：像 `/ask/<编号>` 一样从 Ops 写的公开文件读这条问答（`publicJson`、`publicDetail`），用 `renderPublicAnswerPage` 画成 ask 页面本身（和 `/s/` 分享页共用 `renderAppPage`：页面骨架、`#ask-shared`、给搜索引擎和不跑脚本的读者的同一份文字），canonical 指向 www 的公开页、不带结构化数据，搜索引擎照旧读 www 那页。不缓存（Ops 撤下一条，链接马上不在，显示「这条问答不在了」）；读者打开计入 `all:share_view`（`countShareView`，和 `/s/` 页的读者算在一起，爬虫不算）。「反馈或举报」复制的仍是 www 的网址。

同一天还调了地图字号：手机上主题名11.5号、年份10.5号并标在每年开始的线下，图下首句13.5号；图里主题名和图下说明左对齐（`home.css` 手机上说明的左右留白改成20px）；说明换行不留单字（`text-wrap: pretty`）。

## 每个回答问完就有网页（2026-10-14）

立正：「问完 这个页面就生成了 url就固定了 就可以直接分享了 也没有什么凭证 或者要脱敏的地方 不需要点分享才能分享 天然就是能分享的 提问人其实只是贡献了一个问题 剩下都是我们的」；10-05 之前的「如果麻烦的话直接扔掉都行 我们架构尽量清晰robust」。

- **存档时建网页**：Builder 的 finish 带 `share_word`（只有 answered 能带，`opsEvent` 检查），`OPS_FINISH_SCRIPT` 在同一个脚本里给 v4、非 apply 的已回答记录建网页：记录的 day、第一个空着的词（`PAGE_ADDRESS_LUA`，分享脚本 `SHARE_SCRIPT` 用同一段），写 `share_slug`、`shared_at`，进 `shares`（站点地图）。脚本回 `{这次完成了没有, slug, day}`；重试找到已建的那个；记录已有网页（提问人先分享过）就用它。带了词的 finish，`storeOpsEvent` 回 `{ok: true, share: "<day>/<slug>"}`，不带词的照旧只回 `{ok: true}`（旧 Builder 只认这个）。`api/ask-lizheng-query.ts` 回复之后用 `waitUntil`（`@vercel/functions`）写这条回答的副本（`copySharedAnswer`），不拖慢回答。
- **页面**：结果的 `share.url` 就是网址，主页问答区和 ask 页直接显示（`answerPage`），不再自己调 `auto`；只有旧 Builder 没给网址时，不是处境问答（无 context、非 apply）的才照旧带 `auto: true` 去建。复制、发送、二维码照旧带 `auto: false` 记一次分享、领奖励。
- **「别人在问什么」**：Ops 的卡片和公开问答带 `share_url`（这条问答记录的网页），`discoveryLink(id, page)` 用它，没有时才是 `/q/<编号>`；`/q/<编号>` 路由读到 `share_url` 就 308 跳过去（`publicDetail` 只认 `https://ask.lizheng.ai/s/日期/词` 形状），没有才照旧画页面。2026-10-05 00:20 UTC 之前的公开问答和种子题由 Ops 撤下，其余还没网页的由 Ops 一次补建（Ops 仓库 `shared/discovery-pages.ts`，它用的地址脚本和这里同一段，测试拿这里的分享脚本核对）。
- 撤下只从「别人在问什么」和公开问答页拿掉，网页还在；Ops 删记录，网页才 404。

## 主站和 ask 用同一个地址（2026-10-14）

立正：ask.lizheng.ai 也是 lizheng.ai 这个个人主页的一部分，能不能自动、可扩展地合起来，「这样既能用 ask.lizheng.ai/url 也能给主站提供 SEO」。

- **一个问题，一个地址，两种看法**：人用的是 `ask.lizheng.ai/s/<日期>/<词>`（分享、打开、接着问）；搜索引擎读的是主站上同一个地址 `www.lizheng.ai/ask/<日期>/<词>`。只对进了「别人在问什么」的问题这样做（自动精选把过关）；别的回答的网页仍只在 ask 上，照旧给搜索引擎。
- **主站**：`api/ask-lizheng-public.ts` 按地址出页（`vercel.json` 新路由，`publicCardOf` 在公开索引里找 `share_url` 是这个地址的那张卡），canonical、结构化数据、列表 `/ask`、站点地图 `/ask/sitemap.xml` 都用新地址（`wwwPagePath`）；旧的 `/ask/<编号>` 301 永久跳到新地址。页面底部「在问问立正里接着问」打开 ask 上的同一条，「问类似的问题」改成次要按钮。
- **ask**：`/s/` 页面如果是公开问题，canonical 指向主站那一页、不带结构化数据（`renderSharePage(share, { searchPage })`，`wwwPageOf`）；`/s/sitemap.xml` 只列不在主站上的回答。
- 判断「是不是公开问题」读公开索引，`shared/ask-public-cards.ts` 在热函数里留五分钟，主站问答页和 ask 网页共用，多少人看都只是五分钟读一次。刚发布的问题最多五分钟后 ask 页才指向主站；撤下的，主站那页 404，ask 页最多五分钟后指回自己。

## 回答的备用模型（2026-10-15）

10-15 早上 DeepSeek 有一个多小时个别请求卡住，几次提问超时（其中一条因此没进「别人在问什么」）。立正同意加备用：DeepSeek 30秒还没开始写、或在写之前出错，问问立正改由 OpenAI 的 gpt-5 重答一次（ask-lizheng 4e8b5f0，`server/answers.py` 的 `BACKUP_MODELS`，`/api/meta` 的 `backup_model`）。

- 这个站跟着改了三处：同步来的公开问答说明（`shared/ask-public-qa.js`）多了 `{backup}`，首页问答区读 `/api/meta` 的 `backup_model` 传进去（「DeepSeek写回答（它没有及时回应时改由OpenAI写），OpenAI找资料」）；隐私政策的 OpenAI 一条写明它也是回答的备用、接收和 DeepSeek 相同的内容（`tests/ask-public-qa.test.ts` 查两种语言）；App 的同意弹窗在同步来的页面里，同意范围加了备用，App 用户会被重新问一次。
- 上线顺序：先这个站（页面在问答服务给出 `backup_model` 之前不显示备用、不发 `ai_consent_backup`），再部署问答服务。

**2026-11-22 删掉了备用**（立正：出于合规考虑；苹果后台的中国大陆合规声明要回答模型的国内备案，gpt-5 没有）。问答服务（ask-lizheng 76df0ea）不再把问题交给另一家模型：DeepSeek 30秒没开始写或请求在写之前失败时，向同一个模型再请求一次；`/api/meta` 不再带 `backup_model`。这个站跟着改：同步来的公开问答说明去掉 `{backup}`，首页问答区不再读 `backup_model`；隐私政策 OpenAI 一条删掉「也是回答的备用」那一句、日期改为 2026-11-22，OpenAI 仍写明用来匹配资料（`tests/ask-public-qa.test.ts` 查两种语言都不再提备用）。上线顺序和加的时候相反：先部署问答服务（停用备用），再上这个站（改说明），说明任何时刻都不比实际少。App 的同意范围变了一次，App 用户下次提问前会被重新问一次。

## 反馈问题（2026-10-15）

立正要一个「汇报bug」的快速渠道，尤其是等回答的时候。页面（ask 页等回答时、回答没完成后、回答下面、首屏底部；主页问答区等回答时、没完成后、回答下面）点「反馈问题」，补一句或不写，发到 `POST /api/ask-lizheng/report`（`api/ask-lizheng-report.ts`，只认 www 和 ask 两个来源）。`shared/ask-report.ts` 检查固定字段（写的话、问题、提问时间、等了多久、最近一次进展、进行到哪、出错代码、回答状态、回答网页、模型；没有处境），按网络（每天10条）和全站（每天40封）计数，键 `ask:report:v1:*` 两天后过期，再用 `ASK_AUTH_EMAIL_API_KEY` 经 Resend 发邮件给立正，加上 UA、发送时间和主站版本。超出限量回 429，邮件发不出去回 503；无头浏览器和爬虫的请求不计数、不发邮件，照样回 204，所以线上检查不会吵到他。页面这边的字段和文案在 ask-lizheng `src/report.js`，同步成 `shared/ask-report-client.js` 给主页用（`version.json` 的 `report_sha256` 守着不被本地改）。隐私政策中英文写明了发什么、发给谁、留多久。

## 架构体检（2026-10-15）

立正：「整体梳理一下这个产品，看看架构上是不是都合理稳定了？」，看完报告后「需要修改的修改」。本站这边改了四处（c9f14cf、88815e0、a0e52c3、48bbcd9）；回答服务和后台的改动见 ask-lizheng 的 `docs/PRODUCT.md`「架构体检」和 Ops 的文档。

- **转发不再卡在25秒**：Vercel 要求 Edge 函数25秒内开始回话。10-15 有两次提问被切断（504），Builder 一两秒内就开始处理了，回应却二十多秒才到这里。`api/ask-lizheng.ts` 现在12秒（`STREAM_BY_MS`）内没收到 Builder 的回应，就先给页面回一个边等边发心跳的流，Builder 的回答之后照常流过来；12秒内到的照旧原样转发，状态码不变。这之后才到的拒绝（次数用完、模型变了、保存没确认）在流里变成 `error` 事件，带着 HTTP 拒绝时同样的字段和 `status`、`scope`；主页问答区（`client/src/lib/ask-lizheng.ts` 的 `parseAskFrame`，当天晚些时候随主页问答区一起删了）和 ask 页（ask-lizheng 5e980bf 的 `refusal()`）对两种拒绝说同样的话。页面已经走了才到的回应不再读。测试：`tests/ask-lizheng-relay.test.ts`。
- **每日体检**：`shared/ask-health.ts`，和数据库检查同一个 Cron（`api/ask-lizheng-db-watch.ts`，04:00 UTC，`vercel.json` 给这个函数90秒，够把睡着的回答服务叫醒）。只读次数和时间，不读问题和回答，有问题才发一封信（同一把 Resend 密钥，收件人同上）：昨天（北京时间）的提问大多没答完或有几个一直没结果；Ops 的自动整理两小时没跑完、停在某条记录或数据库上、落后最新提问三小时以上（读 Ops 每轮写的 `ask-ops:{v3}:discovery:curate-health`）；公开文件的心跳超过15分钟；最近一次每日备份超过30小时（读 Ops 写的 `ask-ops:{v3}:backup-health`）；公开问答到5000条容量的八成（每周最多提一次；同日晚起上限取消，改成问答存档到数据库套餐的七成，见下文「十万、百万条」）；回答服务的 `/api/meta` 两次都没回应就绪。记录在 `ask:watch:v1:health`。Builder 账号的花费上限、免费托管到期、部署状态和线上资料版本要 Builder 的令牌，本站不持有，由 ask-lizheng 的 `health` 工作流每天查。测试：`tests/ask-health.test.ts`。
- **认不得的字段不再让记录读不出**：`shared/ask-archive-answer.ts` 的 `archivedAnswer(value, lenient)`。来自 Builder 存档的回答（writer 存档时，分享页和分享副本读记录时）宽容地读：多出来的字段丢掉，存档里就不存它；格式坏了的已知字段照旧拒收。本站自己写的公开版本、立正在后台提交的内容（ops-gateway 的保存）照旧严格。10-11 Ops 因为一个新字段停更了一天，而本站的 writer 如果比 Builder 晚认识新字段，会拒绝存档、也就拒绝所有回答；现在两种都不会了。Ops 同一天（58164e0）改成同样的读法。
- **同步 ask 页只认最新的 main**：`pnpm sync:ask-app`（`scripts/sync-ask-app.mjs`）原来只在提交不在 origin/main 上时警告，而 main 上任何一个旧提交都算在上面；默认读的那份 ask-lizheng 本地副本曾经落后 main 很多，从它同步会把旧页面推上线。现在落后 origin/main 就拒绝，什么都不改。

## 主页问答区只是入口（2026-10-15）

体检报告建议：主页问答区和 ask.lizheng.ai 是两套界面（各约三千行），每个功能都做两遍；改成「提问框 + 别人在问什么」，点提问或点开一条就进 ask.lizheng.ai。立正：「三件都按你的建议做」。

- **主页留什么**（`AskLizheng.tsx`，说明见 [ASK_LIZHENG_INTEGRATION.md](ASK_LIZHENG_INTEGRATION.md)）：两种问法的提问框、框下的提问说明和「说明」、「别人在问什么」（两份列表、点赞、再看N个、看更多问题）；英文页两个例题，框里一句「问题会在 ask.lizheng.ai 打开，那一页是中文，可以用英文问」。版面和 10-12 的一样，只少了「结合我的处境」和次数那一行。
- **交接**：点「提问」新标签打开 `https://ask.lizheng.ai/#q=<问题>`（从哪读起加 `&mode=find`），主页的框清空。问题在 # 后面，不进任何服务器的日志。ask 页（ask-lizheng 21ea492 的 `src/home-question.js`）只在这一页从 www.lizheng.ai 打开时自动发出，别处来的只放进输入框；改了问题或问法就不自动发。「说明」里写回答的服务，在有人点进问题框或打开「说明」时读 `/api/ask-lizheng/meta` 填上名字。
- **列表**：每一条是新标签打开它自己网页的链接（`discoveryLink`）。
- **统计**：主页不再记 `ask`、`answer`、`source`、`export`、`d_similar`、`d_share`；一个问题只在 ask 页记一次（`from: home`），Ops「使用情况」主页那一行的「提问」从这天起没有数，存档的 entrypoint 都是 standalone。
- **删掉的**：只给主页问答区用的 `client/src/components/home/AnswerMap.tsx`、`client/src/lib/ask-lizheng.ts`（流式读回答）、`ask-account.ts`（登录和次数）、`ask-share.js`/`.d.ts`（图片和PDF）、`ask-share-link.ts`（`isAnswerPage` 挪进了 `ask-discovery.ts`）、它们的测试 `client/src/lib/ask-lizheng.test.ts`，`ask-discovery.ts` 里原地读回答的 `discoveryDetail` 和 `discoveryPage`，`home.css` 里用不到的约一千三百行样式（`.lz-ask-*`、`.lz-founding`、`.lz-map-*`）；`pnpm sync:ask-app` 不再拷材料地图（`shared/ask-answer-map.js` 删了，`version.json` 少了 `answer_map_sha256`）。服务器那边用的出处归属、公开问答说明、反馈格式、页面骨架照旧同步；`AskSource` 类型挪进了 `shared/ask-source-attribution.d.ts`。几份测试里只测主页代码的部分一起删了，服务器的部分留着。
- **测试**：`pnpm check`、`pnpm test:ask-lizheng`（508）、全站 556；本机预览电脑和手机宽度都看过，交接在本机用无头浏览器试了六种情况（从主页来、从哪读起、别处来、没有来源、发出前改过、列表链接）。

## 「别人在问什么」全都放（2026-10-15）

立正：「不管你有没有结合我的处境，都放上去」「不要 AI 判断给不给别人看，全都放」「最新的 feed……默认就是所有东西都看」。提问前的说明一直是问答公开、不记名，隐私政策写的是同意公开使用问题、完整回答和出处，所以这在原来说过的范围里。

- **存档时建网页**：`shared/ask-ops-storage.ts` 的 `OPS_FINISH_SCRIPT` 给每个回答过的 v4 问题建网页，「结合我的处境」的也一样（之前跳过 apply，要提问人点分享才建）。测试 `tests/test_ask_ops_lua.py`。
- **长问题**：公开问答的问题上限从300字放到2000字（问题本身的上限）：`shared/ask-public-page.ts` 读公开索引和详情、`shared/ask-ops-gateway.ts` 后台保存。网页标题照旧截到56个字。
- **说法**：主页「别人在问什么」下的说明改成「真实的提问和回答，原样展示。」（英文同步）；隐私政策中英文改成每个回答过的问题都会原样公开（带处境和接着问的也一样），DeepSeek 那条改成它只给公开问答归主题、不决定是否公开；ask 页的说明和 App 同意页随 `pnpm sync:ask-app` 从 ask-lizheng c5a8b35 同步过来。
- 后台（Ops）怎么发、怎么一次补发 10-05 以来被跳过的，见 ask-lizheng-ops 的 docs/public-discovery.md「全都放」一节；回答服务那边见 ask-lizheng 的 PRODUCT.md 同名一节。


## 一段对话一个网页（2026-10-15）

立正：「多轮对话应该在同一个 URL 里边」「讲的时候也应该是第一个问问题，而不是把多轮对话变成了不同的问题」「如果整个页面的设置没有为多轮对话进行考虑的话，我们在这儿也考虑好」。

- **哪个问题是对话的标题**：`shared/ask-ops-storage.ts` 的 `CONVERSATION_HEAD_LUA`：这段对话第一个回答过的 v4 问题，找到后记在 `ask-ops:{v3}:conversation-head:<对话>`，不再变（那一问被删，整段对话的网页就没有了，不会让追问顶上去）。以前的对话第一次用到时现找现记。Ops 用同一段文字决定发布哪一个问题（一字不差，Ops 的测试比对）。
- **存档**：`OPS_FINISH_SCRIPT` 只给这个问题建网页；追问不建，回给 Builder 的是对话的网页（标题那一问还没有网页时，用追问带来的词给它建）。分享（`SHARE_SCRIPT`）同理：追问分享的是对话的网页。
- **网页**：`SHARE_PAGE_SCRIPT` 返回标题那一问，再按问的顺序返回它之后每个答完的追问（最多40个；紧挨着又问了一遍的同一个问题只显示一次：重试时第一次其实答完了、只是没送到页面，提问人看到的是一个回答）；以前追问自己的网址返回 `MOVED`，`api/ask-lizheng-share.ts` 301 到对话的网页；网站地图不列追问的旧网址。`shared/ask-share-page.ts` 把整段对话放进首屏 HTML（每问一个 `article.turn`，后面的写「追问」，各自的出处锚点 `t<n>-source-<id>`，只有最后一个回答下有「也可以接着问」）和 `#ask-shared` 的 `turns`；搜索引擎的结构化数据只有第一个问题。数据库连不上时用的副本（`share/<日>/<词>.json`）只存第一个问题，Ops 删追问时不必管副本。
- **主站的公开问答页**（www.lizheng.ai/ask/<日>/<词>）：问题和回答照旧读 Ops 的文件，追问从存档实时读（`api/ask-lizheng-public.ts` 的 `followUpsOf`，读不到就不显示），只列回答引用了的出处；页头写「追问N次」，「也可以接着问」用最后一个回答的。CDN 缓存10分钟，追问最多10分钟后出现。
- **「别人在问什么」点开一条**：`api/ask-lizheng-discovery.ts` 的 detail 多带 `turns`（`shared/ask-conversation.ts` 的 `followUpsOfPage`，和 www 页同一个读法，CDN 一分钟），ask 页原地展开时接在回答下面。
- **ask 页**：随 `pnpm sync:ask-app` 从 ask-lizheng 23d51c4 同步（别人网页上提问是提问人自己新开的对话，立正确认；「我的提问」只存他自己问的部分）（整段对话、我的提问一段一条、接着问还在同一页、「回答从哪里来」的三个数）。帮助页「别人在问什么」那条和隐私政策中英文改成一段对话一条、追问在同一个网页里；「我的提问」写成一段对话一条。
- 测试：`tests/test_ask_ops_lua.py`、`tests/test_ask_share_lua.py`（同一段对话、第一问没答上、标题那一问被删、追问被删、以前追问的网址）、`tests/ask-share.test.ts`、`tests/ask-public-page.test.ts`、`tests/ask-public-files.test.ts`。

## 十万、百万条（2026-10-15）

立正看了可扩展性复查后：「最新的就直接排序，最常见的应该是稳定的，不应该每次访问实时计算」「公开回答我们要假设会有10万，100万条。为啥上线只有5000这么低？」「每日备份最好存到数据库而不是内存对吗？」。Ops 去掉了5000条上限，按主题、按天写文件，备份分段写（ask-lizheng-ops 的 docs/public-discovery.md「十万、百万条」、docs/backup.md）。本站跟着改成没有一处读全部公开问题：

- **公开问答页**（`api/ask-lizheng-public.ts`）：一个问题读三份文件：它自己（按地址，`action=page`，`public/page/<日>/<词>.json`）、它所在主题最新的12条和主题的提问数（`action=topic`，「N次类似提问」用这个数）、最近问（`public/recent.json`，「别人还问了」先同主题、再最新的）。只有心跳标明支持且两者版本相同时才读精简列表，否则沿用完整列表。列表和日期索引每次都向存储核验，只有收到304才复用上次的内容。旧的 `/ask/<编号>` 读 `detail` 再 301。提问日期取网址里的日期。后两份读不到时页面照样出，只是没有「别人还问了」。
- **`/ask`**：读日期列表（`public/days.json`，每天几条和总数），再从最新的一天往前读，凑满一百条或读满七天；下面按月列出每一天。**`/ask/<日期>`**：那一天的文件（`public/days/<日>.json`）。**网站地图**：`/ask/sitemap.xml` 是索引，每天一份 `/ask/sitemap/<日期>.xml`。一份网站地图最多五万条，一天远到不了。
- **同一问题的不同问法**：原来每次渲染都把所有问题两两比一遍（`representatives`，问题越多越慢，五千条要七秒）。现在 Ops 写文件时在后来的问法上记 `duplicate_of`，页面只看这个字段：有它的不收录、不进列表和网站地图。跨主题的同一问题不再合并计数。
- **ask.lizheng.ai 的回答页**：是不是已公开、搜索页在哪，按地址读那一份文件（`wwwPageOf`，不再读全部）；`/s/sitemap.xml` 不列已公开的，由 `SHARE_LIST_SCRIPT` 看这条记录有没有已发布的公开问答（`discovery:source-items` 和 `discovery:published`）。
- **主页「已有N个公开问答」**：读日期列表的总数（含同一问题的不同问法）。
- **每日体检**：去掉5000条的提醒，改成「问答存档约多少 MB，数据库套餐上限多少」：最近一份备份的 `raw_bytes`（接近库里存了多少）到套餐（数据库检查记下的 `maxmemory`）七成时提醒，每周最多一次；满了 Upstash 会自动升级，网站不停。
- 删了 `shared/ask-public-cards.ts`（读全部问题的那一份），和没有页面在用的旧分页列表 `/api/ask-lizheng/discovery/questions`（Ops 同日删了 `list` 和全部问题的 `index`）。Ops 还记下每条后来的问法对应哪条第一问法：第一问法撤下后，后来的问法会重新写成第一问法，进列表和网站地图。测试：`tests/ask-public-page.test.ts`、`tests/ask-public-files.test.ts`、`tests/ask-share.test.ts`、`tests/ask-discovery-gateway.test.ts`、`tests/ask-health.test.ts`、`tests/test_ask_share_lua.py`。

## 公开列表刷新（2026-10-31）

Ops改为每分钟处理已完成的回答，仍在生成的记录独立等待最多5分钟，避免提前扫描漏掉慢回答。文件同步和CDN缓存继续沿用。

主站中文问答区与ask首页共用刷新调度：前台每分钟检查，回到前台时再读；ask从对话返回首页时也重读，离开首页就停止。阅读中的列表有变化时显示「有更新，点击查看」，点击后才替换，避免位置跳动；「刷新列表」和重新选择排序可主动更新。撤下或修订的可见问答立即更新，不等待点击。后台刷新失败保留原列表。`pnpm sync:ask-app`同时同步`src/discovery-refresh.js`到`shared/ask-discovery-refresh.js`，版本文件校验这份调度代码。每日体检将`stopped: generating`视为正常短暂等待。


## 主页问答区重新排布（2026-12-03）

立正：公开的那句应该放在最新问答上面，告诉大家这里是公开的；说明应该放在对话框下面，并讲依据多少材料。

- 章头只有名字。对话框下面：说明（含材料数量）和「打开完整页面」。「这里像在讲座上举手提问：问答会公开，但不记名。只写愿意当众说的话。」连同「说明」在「别人在问什么」的列表上面；没有列表时（英文页、列表读不到）留在对话框下面。原来列表上的「真实的提问和回答，原样展示。」不再显示（支持页那句不变）。
- 材料数量来自问答服务 `/api/meta` 的 `counts`（`yuzheng_solo_transcripts`＋`guest_sources`、`yuzheng_articles`、`corpus_zi`、`corpus_first_year`），构建时写进 `shared/ask-corpus.generated.ts`，写法在 `shared/ask-corpus.ts`。问答服务改了这些键名，构建会沿用旧数并在日志里说原因，要跟着改 `scripts/sync-ask-corpus.ts` 的 `KEYS`。
- 主页不再有「公开判断」一章，使用统计的 `c_calls` 从这天起不再增加（键留在 `USAGE_MARKS` 里，旧数据照常显示）。
- 检查：工作区 `tools/check_ask_essays.py`；本机看带真实列表的构建版用 `tools/serve_dist_relay.mjs`（launch 配置 `wall-dist-relay`，3212，只转发读取）。

## 原文写出名字（2026-12-22）

ask-lizheng 同日改了回答页（那边 `docs/PRODUCT.md` 同一天那一节：立正看到有人要文章链接、却没看见角标，说「我们的连接那个角标可能很多人看不到」）。本站跟着改的：

- **公开问答页**（`/ask/<日期>/<词>`）：结论下面列出用到的原文，整行可点，超过四份先列三份、其余指到下面的「出处」；引用两份以上时，每段末尾写出这一段用到的原文名；角标有底色、更大。`sourceTitles` 和 `sectionSources` 在 `shared/ask-public-page.ts`，类名和 ask-lizheng 的样式一致，回答页给搜索引擎的那份文字（`shared/ask-share-page.ts`）用同一套。
- 段末原来的「出处 1 2」（正文没有角标时才有）由原文名代替。
- 回答页的地图现在在正文后面，三份以上才显示；分享按钮在回答顶部也有一个。都来自同步过来的页面文件。

### 同一天：回答页的地图改成跟着走的时间线

ask-lizheng 那边 `docs/PRODUCT.md`「一条时间线，从提问跟到读完」。本站只多一个地址：`ask.lizheng.ai/api/answer-map/names`（每道细线的标题、原文和相近的几份），`vercel.json` 转到同一个函数 `api/ask-lizheng-answer-map.ts`（`?file=names`），缓存方式不变。上面「地图现在在正文后面，三份以上才显示」由这条代替。

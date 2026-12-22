# 从公开材料到读者页面

这轮范围是 /ideas、嘉宾目录下的个人页、问答、项目墙、项目作者、讲稿、中译文章和书章。英文讲稿使用英文练习。/topics 沿用原来的六篇。

**首页、关于、课程不放这类导读链接。** 2026-12-21上午各加过几行，当天立正看了审阅意见后同意拿掉：这三页各有自己要讲的事，每章中间插一行别的故事，读者不知道该先看什么。首页从页脚「按问题阅读」到 /topics，以后更新这套内容时也不要加回去。`scripts/library/audit.py` 不要求这三页有导读。

## 哪些内容会更新

问答和项目仍读各自的公开文件。作者页直接由当前公开项目生成，少于三篇、不到两个日期、署名冲突或没有已核实的 City 标识就不建页。原帖下架后作者页也会在下一次数据及缓存更新时收缩。相同名字不能合并。项目墙来源更正放在 shared/project-wall.ts，按编号和当时的短地址同时核对。保留来源和日期，交易额、收入、付费次数、用户数分开表述。

问答只对可索引的页面展示补充导读。首答、每轮追问分别认领出处，嘉宾反向链接只用首答。章节要求同一视频且能找到该时间点之前不超过 25 分钟的章节。不同剪辑只提示版本。做客节目用已发布的做客目录。编辑题意和共同出处建议绑定答复的更新时间。检索依据有两种，原文对读跟随具体出处，单纯主题匹配只给阅读练习。共用出处要求至少两份材料和共同主题，并避开已有推荐。

人物发言、对读、项目沿革和讲稿练习需要人编辑。主要入口是 shared/guest-reading.ts、shared/library/listen.ts、shared/library/comparisons.ts、content/ideas.ts、content/reading-companions.ts 和 content/library/。发言用公开逐人核对文档，问答标记 AI 身份。不得把嘉宾的话署给主持人。纯文本命中仅展示原帖用词，可回到原帖查找。没有从工具名推断实际技术选型。

## 刷新本地快照

部署不读取私有数据库。以下命令在站点根目录执行。另建一个权限受限、位于仓库之外的空目录作为 CACHE，OC 指向 shared/guest-catalog-pin.json 锁定版本的本地 Open Context。Python 用 requests、beautifulsoup4、lxml。posts.py 使用本机授权环境里的 CIRCLE_V2_TOKEN 仅读取公开板块发过的帖子，仅保留与公开墙编号及地址都一致的净文本。禁止把令牌、原始快照或模拟页面放进站点、日志和补丁。

```sh
umask 077
python3 scripts/library/snapshot.py --cache "$CACHE" --refresh
python3 scripts/library/posts.py "$CACHE"
python3 scripts/library/inventory.py "$CACHE" "$OC"
python3 scripts/library/compile.py "$CACHE" "$OC"
pnpm exec tsx scripts/build-ask-sitemap-exclusions.ts "$CACHE/exceptions.json" --apply
pnpm check
pnpm test
pnpm build
pnpm exec tsx scripts/library/render-qa.ts "$CACHE"
python3 scripts/library/audit.py "$CACHE"
```

快照脚本会单独复查上次排除、现已不在站点地图里的 noindex 地址。只在实际读到同一版本的 noindex 时继续排除。回看日期归档中新出现的问答，核对重复问题是否真的内容相同。source 校验要包括不同版本、撤回、失效、非主讲人和失去公开身份的情况。快照结果只对这一次核验有效。新材料更改后，重新审查生成的差异和旧的手写案例。不要把上轮的更新时间无条件批量刷新。

## 验收与观察

coverage.csv 每个规范路径一行。body 在问答指有章节、日期对读、共同出处或阅读提示，在项目指有原帖定位、阅读问题或连续更新。any 另计工具名、作者页入口、节目身份等辅助信息。栏目会重叠。coverage.json 列出逐项统计和错误。模拟的问答只用于模板和证据链回归。原始页的各段分隔、追问标题、主题、发布日期与部分元数据无法从扁平文本复原，不能把这个目录发布。

发布前核对主地图、项目地图、问答日地图、robots、规范地址、JSON-LD、来源次序、章节锚点和作者集合。实际发布后再请求生产地址，抽检手机页面和几个不同类型的入口。在 Search Console 中按路径分别观察收录、曝光、点击、查询词，保留发布前 28 天与发布后 28 天两个等长窗口。Vercel 中的 Home Link、Ask Page Link、Project Page Link 按页面类别和去向看点击。对 AI 搜索固定问题、语言和时间，分别记录是否引用了对应页面、是否把观点说对、是否正确区分立正与嘉宾。站点地图、渲染通过率和搜索实际收录分开记录。

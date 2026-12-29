# 立正的文章（`/writing`）

立正写的50篇中文长文，都发在超线性学院。2026-12-27起全文也放在个人站：先放了16篇，同一天立正说「我社区里写了那么多文章 要不合适的都放到writing里？」，又加了34篇。列表页 `/writing`，每篇一页 `/writing/<slug>`。入口在关于页「经历」和中文页脚，首页不放。每页链接社区原帖，讨论仍在那边。

## 这里有什么

| 路径 | 内容 |
|---|---|
| `essays.json` | 列表页的标题、介绍和分组；每篇的标题、原帖地址、首发日期（太平洋时间）、一句话介绍、图片说明，以及和原帖不同的地方：`wide`（图里的字要读得清，放满宽度）、`drop_images`（不放的图）、`tables`（截图改成的表格）、`videos`和`clips`（嵌入的视频和视频片段的说明）、`replace`、`drop`、`drop_after`（改掉或去掉的句子）、`cut`（去掉的整段：从哪句到哪句，换成什么）、`note`（页面顶上的说明） |
| `source/<slug>.html` | 原帖正文，从Circle读出。不放的图只留一个占位 |
| `html/` | **生成的**正文和 `articles.json`。构建时由 `scripts/essay-pages.ts` 套上页面 |

`client/public/writing/essays/` 里的网页图片、视频片段和分享图也是生成的。

## 改了以后

```
python3 scripts/writing/build_essays.py
```

需要Pillow、BeautifulSoup和带Playwright的Node（分享图用；只改正文时加 `--no-share-images`）。Playwright自带的浏览器不在时，用 `CHROMIUM_EXECUTABLE_PATH` 指到本机的Chrome。原帖里找不到要改的那句话、图片数量对不上，脚本会停下来。生成的文件一起提交，Vercel构建只读它们。

社区原帖改了，这里不会自动跟着变：重新读一次正文放进 `source/`，再跑脚本。改过以后更新 `essays.json` 的 `dateModified`（sitemap用它），上线后提交IndexNow（见 `docs/seo-geo.md`）。

## 加一篇之前

- 只放立正自己写的、社区里不登录就能看的帖子。会员专享的帖子不放。
- 别处已有一份也可以放，以这里为原版。其中21篇在知识库（knowledge.superlinear.academy）上也有全文，2026-12-28起那边的canonical都指到这里。新加的文章如果知识库也有全文，或者这里改了网址，要同时改知识库仓库的 `content/lizheng-originals.json` 并部署。
- 过两年还值得读。工具对比、某个版本的教程、当周的记录、招人和课程通知不放。
- 站上还没有讲同一件事的页面。已有的，改成从社区帖链到那一页。
- 只在社区里说得通的话（下期预告、评论区见、给学员的招呼、课程广告和折扣码）去掉，或者改成链到原帖。链到会员专享帖子的，去掉链接。
- AI参与写成的，在页面顶上说明。

## 2026-12-27看过、没有放的

| 社区帖 | 原因 |
|---|---|
| `strategy-analysis` | 大部分内容已在 `/decks/strategy-analysis` |
| `fake-learning` | 约一半内容已在 `/decks/fake-work-fake-learning/zh` |
| `hypothesis-testing-alpha-beta-power-mde` | 和 `/writing/statsig/hypothesis-testing-explained` 讲同一件事 |
| `qinqin` | 几乎都是嘉宾的原话，已有嘉宾页和访谈全文 |
| `sb-list-ai` | 大部分是Gemini的回答 |
| `simplistic` | 没写完的笔记 |
| `lizheng-context` | 帖子里写明是AI整理的 |
| `ai-builders-redesign-2026-11` | AI写的，大部分是课程介绍 |
| `200-codex`、`share-your-projects/podcast` | 当时的工作记录 |
| `alice-priscilla-karant`、`posts/community` | 课程推荐和招人，有时效 |
| `video-production` | 贴进来的提示词和设备清单 |
| `o3-vs-cursor`、`deepseek-r1`、`coding-ai` | 讲的是当时的工具和版本，已经过时 |
| `posts/ai-agents`、`competency` | `ai-product-levels` 讲得更完整 |
| `posts/ego` | 没写完 |
| `posts/recording` | AI整理的嘉宾分享 |

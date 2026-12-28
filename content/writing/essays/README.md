# 立正的文章（`/writing`）

立正写的16篇中文长文，先发在超线性学院。2026-12-27起全文也放在个人站：列表页 `/writing`，每篇一页 `/writing/<slug>`。入口在关于页「经历」和中文页脚，首页不放。每页链接社区原帖，讨论仍在那边。

## 这里有什么

| 路径 | 内容 |
|---|---|
| `essays.json` | 列表页的标题、介绍和分组；每篇的标题、原帖地址、首发日期（太平洋时间）、一句话介绍、图片说明，以及和原帖不同的地方：`drop_images`（不放的图）、`tables`（截图改成的表格）、`replace`、`drop`、`drop_after`（改掉或去掉的句子）、`note`（页面顶上的说明） |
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
- 全文只有社区那一份。Substack、知乎、公众号上已有的，搜索引擎早就认了那边的地址，再放一份没有用。
- 站上还没有讲同一件事的页面。已有的，改成从社区帖链到那一页。
- 只在社区里说得通的话（下期预告、评论区见、给学员的招呼）去掉，或者改成链到原帖。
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

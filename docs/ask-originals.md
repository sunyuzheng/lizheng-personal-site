# 中国大陆的 iPhone App：只看原文

2026-12-21。中国大陆 App Store 从 2027-01-31 起要求每个 App 填好两项声明（AI 生成内容、安全评估）才能继续上架。苹果的填法：[App 不提供这些功能，或者在中国大陆关掉、按地区挡住了，就填 No](https://developer.apple.com/help/app-store-connect/manage-compliance-information/view-china-mainland-compliance-information/)。所以 App 在中国大陆换成另一页：输入话题，列出立正自己讲过、写过的原话。没有 AI 写的回答，不展示别人的问答，不保存、不外发读者输入的话。

| 部分 | 在哪 |
| --- | --- |
| 页面 | `client/public/ask-originals/index.html`，地址 `ask.lizheng.ai/originals`，不让搜索引擎收录 |
| 找原文 | ask-lizheng 的 `POST /api/originals`（`server/originals.py`，规则见那边的 `docs/ORIGINALS.md`），由 `vercel.json` 里 ask 的最后一条直接转到 Builder |
| 地区挡板 | `vercel.json` 里紧跟 `/originals` 的两条：中国大陆 IP（`x-vercel-ip-country: CN`）且 UA 带 `AskLizhengApp/` 时，页面转到 `/originals`，除 `/api/originals` 外的接口返回 403。已经装好的旧版 App 也照这条走 |
| App | ask-lizheng-ios 1.0.2 起，中国大陆商店（`CHN`）下载的 App 直接打开 `/originals`，外链都用 Safari 打开 |
| 小组件 | `/api/ask-lizheng/discovery/questions`，中国大陆返回空列表；其他地区给「最常问」前 20 条（旧地址 2026-10-15 删掉后，已装的小组件一直没有问题可显示） |

网页版 ask.lizheng.ai 在浏览器里不变，安卓 App 不变（不走苹果商店）。改这一页时，别加 AI 写的摘要、别人的问答，也别放通往完整版的链接。`tests/ask-originals.test.ts` 按 Vercel 读路由表的顺序核对挡板，并核对页面只引用固定的几个地址。Vercel 的国家条件在本机 `vercel dev` 里不生效，上线后要从中国大陆的网络实测一次。

撤回：删掉 `vercel.json` 的两条挡板，旧版 App 立刻恢复完整版；1.0.2 及以后的中国大陆 App 要另改商店判断。

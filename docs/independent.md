# 立正的自媒体挑战

中文入口 [从会工作，到能独立赚钱](https://www.lizheng.ai/independent)，在中文首页文章之后。页面和分享图体现从工牌到能给一件具体工作报价。餐馆订单是示意，互动里的两种回话是假设。初期只登记意向，预计2027年2月或3月开始，价格和日期未定。正式报名需另行更新，截止时撤下首页入口并停收。分享链接可用 `?from=video`、`?from=deck`、`?from=home`，其他来源合并为direct。

## 名单

[管理入口](https://www.lizheng.ai/ops/independent)仅限生产配置中指定的管理员。登录用本站账号或邮箱验证码，账号验证后再检查独立的 `INDEPENDENT_OWNER_EMAIL`。未登录时不显示人数或内容。仅在确需联络时下载JSON名单，存于私人位置。导出包含邮箱、登记时间及来源。发送前核对取消请求并重新下载。收到取消请求先核实来自登记邮箱，再在管理页提交，删除记录并保留不可直接读出邮箱的防重复登记标识。

用户只同意收本次挑战的报名通知。登记后只在页面确认，不自动发信，不加入其他名单。邮件另行审阅、批准。统计事件只含入口分类或假设案例选择。

## 维护

接口 `POST /api/independent` 仅接受生产站同源提交。记录使用现有私有Redis，独立前缀，基于服务端密钥分用途加密并对邮箱去重。切勿直接轮换 `ASK_AUTH_SECRET`，先规划旧记录与退订摘要的迁移。生产机密留在平台，常规运营走管理页。脚本 `scripts/independent-waitlist.ts` 只供具备完整配置的受控环境和测试使用。

运行 `pnpm check`、`pnpm test:ask-lizheng`、`pnpm build`。线上验证仅用随机 `independent-test-<32位小写十六进制>@example.com`。用同一测试地址先提交，再携带 `X-Independent-Check: roundtrip` 重复提交。仅该保留格式会回读、解密核实，并比对原值删除这一条，响应头应为 `X-Independent-Check: verified-and-removed`。不得使用读者的邮箱测试。

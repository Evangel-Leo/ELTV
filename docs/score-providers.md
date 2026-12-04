# ELTV 3.2 比分源调查与部署

后续的 3.3 版本已接入 BO3.gg 新加坡 Major 完赛源。下文保留 3.2 调研时的记录。 [3.3 实测与接入说明](bo3-sync.md)

调查和网络验证日期为 2026 年 12 月 4 日 UTC。代码从所列 GitHub 仓库默认分支读取。下表的日期是 GitHub `pushed_at`，表示仓库最近一次推送，不代表服务在线承诺。依赖和许可来自仓库清单或许可证文件。没有复制这些项目的业务代码或素材。

## 开源实现审查

| 项目 | 实际请求与数据 | 依赖、许可证和维护状态 |
| --- | --- | --- |
| [tommhe14/CS2API](https://github.com/tommhe14/CS2API) | `cs2api/api.py` 用异步 GET 访问 BO3.gg 前端 JSON，`cs2api/__init__.py` 暴露比赛列表、详情、已完赛和最后一帧。列表包括两队、赛事、地图和系列赛分数。 | Python、aiohttp，MIT。最近推送 2025-08-12，未归档。 |
| [gigobyte/HLTV](https://github.com/gigobyte/HLTV) | `src/endpoints/getResults.ts` 请求 HLTV 结果 HTML 并转成队伍、赛事、赛制和比分。 `connectToScorebot.ts` 从公开比赛页面获取 Scorebot 配置，用 Socket.IO 监听比分和事件。 | TypeScript、Cheerio、got-scraping、Socket.IO。许可文件为 MIT，包清单标为 ISC。最近推送 2025-03-03，未归档。 |
| [fanden/hltv-match-api](https://github.com/fanden/hltv-match-api) | `HltvScraperService.java` 通过浏览器渲染 HLTV 后读取比赛列表和局内 DOM，`MatchController.java` 向下游提供当局地图和队伍得分。源码包含 CAPTCHA 服务和独立的模拟接口。 | Spring Boot、Playwright、OkHttp、Jackson、2Captcha。未发现许可文件，最近推送 2025-10-22，未归档。 |
| [Giantcard5/hltv-api](https://github.com/Giantcard5/hltv-api) | `src/lib/endpoints/getResults.ts` 解析 HLTV 页面，`src/routes/hltv.routes.ts` 通过 Express 包装数据。存在比赛、队伍、赛事和结果路由。 | TypeScript、Express、Playwright、Cheerio、Socket.IO。包清单声明 MIT，仓库未识别到独立许可。最近推送 2025-05-12，未归档。 |
| [Dietze1595/CS2-Get-LiveStats-From-HLTV-Events](https://github.com/Dietze1595/CS2-Get-LiveStats-From-HLTV-Events) | `src/fetcher.js` 优先使用 HLTV 抓取适配器，失败可转到 Fanden 服务。单独的 Playwright 适配器维护地图和回合比分的最后有效快照。模拟数据有独立分支。 | Node.js、Cheerio、got-scraping、Playwright 和可选 .NET 启动器。未发现许可文件，最近推送 2026-06-11，未归档。 |
| [Torokal/TSQ-Bot](https://github.com/Torokal/TSQ-Bot) | `PandaScoreClient.cs` 用 Bearer token 查询 `/csgo/matches`，有分页、预算和 429 处理。 `PandaScoreParser.cs` 解析 `opponents`、`results`、`games` 和状态。Liquipedia Wiki 帮助客户端使用 `action=query` 补充比赛外链。 | C#、.NET 10、HttpClient、System.Text.Json，AGPL-3.0。最近推送 2026-12-03，未归档。 |
| [pkia 技术文章](https://pkia.github.io/blog/posts/2026-08-21-cs2-dashboard.html) · [源码](https://github.com/pkia/cs2-dashboard) | `liquipedia.py` 调用 MediaWiki `action=parse` 读取比赛列表，服务器做缓存和退避。 `bo3live.py` 用 BO3.gg REST 拿系列赛和地图，用 WebSocket 事件触发刷新。文章中的 HLTV 局内替代方案涉及站点防护。 | Python、Flask 和 WebSocket 客户端。未发现独立许可文件。这里只参考了轮询隔离、降级和缓存思路。 |

## 匿名网络验证

网络证据保留 HTTP 状态与必要字段，省略临时响应头及无关赛事。 [探测记录](score-network-evidence.json)

| 数据源 | 实测响应、覆盖和延迟 | ELTV 决策 |
| --- | --- | --- |
| [PandaScore Fixtures](https://developers.pandascore.co/docs/plan-reference) | `GET /csgo/matches/past` 返回 HTTP 403 JSON，`Token is missing`。文档允许免费 Fixtures 层获取赛程与结果。该层的局内实时能力受限。没有已授权 Key，未测本届实际响应或延迟。 | 实现服务端完赛导入器，待开发者配置后发布。 |
| [BO3.gg](https://bo3.gg/) | 匿名请求公开前端比赛列表返回 HTTP 200 JSON，12 场进行中，其中包含新加坡 Major 的 Aurora–100 Thieves 和 FURIA–1win。Aurora–100 Thieves 样本为系列赛 1–0，当前地图 Dust II。单场详情返回 Astralis–BetBoom 完赛 1–2。该届一场比赛的回合快照返回 HTTP 404 JSON，`Snapshot for the match not found`。列表 `Cache-Control` 为 15 秒，未获得可验证的源数据延迟。 | 公开响应仅用于查验。主域 robots 限制 API 采集，未证实独立 API 主机有授权分发政策。未预置 BO3.gg。 |
| [GRID Open Access](https://grid.gg/open-access/) | Central Data GraphQL 匿名响应为 HTTP 200，协议错误为 `UNAUTHENTICATED`。开放计划有申请条件，未确认本届赛事覆盖、响应载荷和实际延迟。 | 取得授权再接入。 |
| [Cito 免费计划](https://cs2-api.org/free-cs2-api/) · [条款](https://citoapi.com/terms) | `GET /api/v1/cs2/live` 返回 HTTP 401 JSON，`MISSING_API_KEY`。免费计划注明每月 500 次、实时数据延迟约 60 秒。匿名请求未证实赛事覆盖或实测延迟。条款要求单独书面协议才能把数据作为第三方 feed/API 分发。 | 暂未启用。 |
| [Liquipedia MediaWiki](https://liquipedia.net/api-terms-of-use) | 条款允许署名使用 MediaWiki 数据，要求压缩请求、可联系的项目标识、缓存和单 IP，`action=parse` 至少间隔 30 秒。公开赛事页可查看，公开工具未取得本届 API 内容响应。没有运维联系资料和单 IP 发布端，未对 API 作自动轮询。 | 适合集中发布端，未加入 APK 直连或宣称验证通过。 |
| [维基百科 REST](https://en.wikipedia.org/w/rest.php/v1/page/PGL_Major_Singapore_2026/html) | HTTP 200，可匿名访问，修订号 1389427634。返回 90 场瑞士轮赛程，响应修订时间为 2026-12-03 17:18:53 UTC。与 12 月 4 日的内置档案相比明显滞后，无法用网页缓存头推断赛果延迟。 | 默认启用。引用原文并链接 CC BY-SA 许可。 |

Cito、GRID 和 PandaScore 的认证错误说明服务入口可达，不能当作赛果接口已经接通。BO3.gg 的可访问结果和代码仓库许可没有提供赛事数据分发授权。HLTV 和 PGL 受保护的接口未被接入。 [HLTV 条款](https://www.hltv.org/terms) · [PGL 官方数据合作](https://runestone.gg/news/pgl-runestone-partnership-2026)

## 已实现

- **最终赛果**由 Wikipedia 默认适配器和构建时配置的授权标准 JSON 源分别获取。Wiki 适配器按 BO1 或 BO3 校验胜者局数，杯赛进行中出现的 1–0 不能作为 BO3 的最终赛果。分源缓存与版本管理可独立回退。合并时，主源已确认的结果优先，备用源补齐缺项。重放瑞士轮失败时保留主源有效快照。档案、引擎、用户手选及撤销状态保持分离。
- **局内数据**走独立可选 HTTPS feed。每条包含赛事 ID、阶段、轮次、队伍排列、BO、系列赛分数、地图和可选回合比分。短时缓存会过期，HTTP `Retry-After` 与退避独立于完赛轮询。只在真实签位上显示数据，永远不以局内数据判定胜者或推进分组。由于没有验证获准使用的上游，默认 APK 未启用这个通道。
- **PandaScore 发布器**在 GitHub Actions 中运行，按配置绑定的赛事阶段读取 `/csgo/matches/past`，只导入能映射到已知赛事、双队、BO 和唯一签位的完赛。弃权、进行中、仅一张地图、乱序比分、未知对阵及歧义重赛均不推进赛制。发布成功才替换静态快照。当前没有本项目的 PandaScore Key 和发布仓库。
- **测试证据**。Chromium 从真实维基百科 REST 响应补回测试档案中移除的 Aurora 1–2 NIP，恢复下一轮已有实赛。正式安装包仍内置原有 87 场已确认赛果。受控 fixtures 覆盖主源异常、分源缓存、积分相冲突、过期局内数据、PandaScore 认证与可接受比分的边界、退避和用户模拟保留。没有 Android 真机运行记录。

## 开发者最少操作

1. 默认 Wikipedia 完赛同步无需任何配置。要加快比分更新，申请 PandaScore 免费 Fixtures Key，并先确认所用计划允许发布供 ELTV 展示的派生赛果。用具备资格的实际 Key 验证本届赛事覆盖后，在发布仓库创建 Secret `ELTV_PANDASCORE_TOKEN`。请勿把 Key 放进 APK、源代码或聊天消息。
2. 设置仓库变量 `ELTV_PANDASCORE_CONFIG`。JSON 形状为 `{"eventId":"singapore","tournaments":{"1":123,"2":456,"3":789}}`。示例数字要替换为实际核对过的 PandaScore 阶段 ID。允许附 `aliases` 对象映射上游名称到现有队 ID。设置 `ELTV_PUBLISH=true` 后运行数据更新流程并确认静态 JSON 已发布。流程每 15 分钟计划运行，平台调度可能有额外延迟。
3. 在构建 APK 时用 `ELTV_FEED_URL` 配置该公开派生 JSON 地址。若另外签到了局内 feed，再用 `ELTV_LIVE_FEED_URL` 配置短时比分接口。两项都是发布者配置，终端用户无需账号、密钥或地址。

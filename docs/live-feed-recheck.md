# 新加坡 Major 实时赛程来源复查

2026 年 12 月 4 日从匿名客户端获取公开端点，核对返回数据、更新时间、单场状态和适用条款。ELTV 3.1 的内置基准截至 11:19 UTC，包含 86 场已完赛结果。

| 来源 | 实测与限制 |
| --- | --- |
| [cs2major.org 比赛 JSON](https://cs2major.org/data/matches.json) | HTTP 200，无需账号。返回 90 场比赛，86 场完赛、2 场进行中、2 场待赛。只有 48 场完赛记录提供双方数字比分。快照为 11:13:09 UTC，比 ELTV 基准早约 6 分钟。页面注明结果由本地档案与 PandaScore 更新提供，未找到允许第三方自动分发的许可。这份 JSON 也未实现 ELTV 的发布格式。 [站点赛程](https://cs2major.org/schedule.html) |
| [维基百科 REST](https://en.wikipedia.org/w/rest.php/v1/page/PGL_Major_Singapore_2026/html) | HTTP 200。复查的英文页面修订仍为 2026 年 12 月 3 日 17:18:53 UTC。继续可用于补充开赛时间。 [内容许可](https://creativecommons.org/licenses/by-sa/4.0/) |
| [Cito API](https://cs2-api.org/free-cs2-api/) | 匿名请求 `/api/v1/cs2/live` 得到 HTTP 401。免费计划每月 500 次，直播数据延迟约 60 秒。条款允许按计划展示数据，但将数据作为第三方数据源或 API 分发需要单独书面协议。 [条款](https://citoapi.com/terms) |
| [PandaScore](https://developers.pandascore.co/docs/plan-reference) | 匿名请求 `/csgo/matches/running` 得到 HTTP 403，返回 `Token is missing`。接口范围及使用许可依订阅而定。 [条款](https://www.pandascore.co/terms-and-condition) |
| [Runestone](https://runestone.gg/news/pgl-runestone-partnership-2026) | PGL 官方数据合作方，合作涵盖 PGL CS2 一级赛事与 Major，持续至 2029 年底。网站说明其提供官方数据分许可，未找到匿名发布地址。 [授权联系入口](https://runestone.gg/#contact-form) |
| [GRID Open Access](https://grid.gg/open-access/) | 有 CS2 开放访问项目。未查证当前项目能够通过其开放计划访问并分发 PGL 新加坡 Major 赛程。 |

没有验证到同时满足匿名访问、数据够新并允许 ELTV 分发的接口。Runestone 是已查证覆盖 PGL Major 的官方授权候选。申请时需确认新加坡赛事覆盖、开赛变更与完赛延迟，以及是否允许面向 Android 用户分发仅含赛程与比分的标准化 JSON。其公开联系方式为 info@runestone.gg。本轮调查未提交授权申请。

## 3.1.1 内置赛果补充

新加坡 Major 第三阶段第三轮，BetBoom 以 2–1 击败 Astralis。两家公开报道均标为已完赛。内置快照更新至赛事报道的修订时间 2026 年 12 月 4 日 13:38:36 UTC，完赛记录增至 87 场。FUT–Spirit、FURIA–1win、Aurora–100 Thieves 缺少已确认的完赛结果，继续留待后续同步。 [esports.gg 比赛报道](https://esports.gg/news/counter-strike-2/cs2-pgl-major-2026-singapore-stage-3-results/) · [赛果页](https://cs2major-singapore.com/en/results/)

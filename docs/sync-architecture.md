# ELTV 3.1 零配置同步

ELTV 3.1 安装后先打开包内的 25 届 Major 档案，再匿名请求默认赛事数据。随包默认源为英文维基百科的新加坡 Major REST 页面，属于赛事快照补充源。它不依赖 ELTV 的常驻服务器。构建者可预置授权发布端，用户可以直接安装。 [赛事原文与编辑记录](https://en.wikipedia.org/wiki/PGL_Major_Singapore_2026) · [REST 数据](https://en.wikipedia.org/w/rest.php/v1/page/PGL_Major_Singapore_2026/html) · [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)

## 数据源比较

| 方案 | 查验和决策 |
| --- | --- |
| A. 直接请求授权赛事 API | 实测未带令牌请求 PandaScore CS2 正在进行接口得到 HTTP 403。PGL 公开页面的前端明确通过 Turnstile 取得访问令牌，再连接实时服务。未找到满足零配置、匿名访问及分发要求的官方赛事 API。 [PandaScore 文档](https://developers.pandascore.co/docs/plan-reference) · [PGL 赛事页](https://www.pglesports.com/cs2/pgl-major-singapore-2026/) |
| B. 直接解析可复用网页 | MediaWiki REST HTML 响应为 HTTP 200，CORS 为 `*`，有修订号和时间。以署名方式只导入可核验的新加坡站瑞士轮赛程及该版本已公布的比分。页面可滞后、改版，且不是官方赛果发布端。 [Wikimedia 使用条款](https://foundation.wikimedia.org/wiki/Policy:Terms_of_Use) · [REST 文档](https://www.mediawiki.org/wiki/API:REST_API) |
| C. 定时验证及发布标准 JSON | 已有独立 GitHub Actions 和导入程序，改为每 15 分钟计划运行。提供授权数据源后可在仓库发布静态 JSON，覆盖本地内置赛事之外的后续赛事与赛果。GitHub 的计划任务可能延迟，仓库尚未连接，流程未上线。 [更新流程](../.github/workflows/update-tournament-data.yml) |
| D. 内置档案叠加远程增量 | 已采用。首次离线也可开始模拟。联网后叠加验证过的赛果和赛程，校验失败继续读最近缓存。内置赛果与 Wiki 冲突时保留内置赛果。 |
| E. 版本化快照 | XMajor 的发布模式证实了按版本加载静态数据可行。ELTV 用独立 JSON 版本或 MediaWiki 修订号处理更新，数据来源与应用包可以独立更新。 [竞品调查](xmajor-analysis.md) |

未接入 XMajor、HLTV 自动采集或 PGL 受访问控制的实时接口。Wiki 默认源仅覆盖新加坡 Major 的瑞士轮，不能靠这个页面发现下一届 Major，也不能用它验证淘汰赛、局中比分和新队标。授权 JSON 能提供这些字段与下一届赛事元数据，现阶段仍缺可发布的上游。无后续授权时，用户在默认模式下可以获取更新文章里已经公布且通过校验的数据。

## 项目审查与实现

- Android 壳为 Java Activity 和本地 WebView。Manifest 已有 INTERNET 权限，HTTPS 请求走原生桥，提供超时、字节上限、禁止重定向以及前后台通知。浏览器用 Fetch，安卓仍从 APK 资源打开首页。原版 3.0 的自定义 URL 有客户端实现，未找到运行中的授权发布端。此前预览的 JSON 是离线快照。
- `app/data.js` 复用 Schema v1 的运行时验证器及缓存。校验队伍 ID、种子、赛事格式、官方对阵可重放性和比分。Cache 以数据源地址区分版本序列。发布时间与最后成功检查时间分别保存。官方赛果按赛事、阶段、轮次及双方稳定 ID 索引。
- `app/wikipedia.js` 在浏览器惰性模板里解析已验证页面格式，只提取瑞士轮比赛表格中的对阵、SGT 开赛时间和可核验的已完赛比分。根据赛制生成的对阵和快照中已有的赛果作为校验依据。文章源通过页脚署名并链接 CC BY-SA。该默认源无需鉴权，不抓取或使用页面队标。
- `app/sync.js` 启动和切回前台时按 TTL 检查。赛事期间每 5 分钟，开赛或结束附近每 15 分钟，其他时间每小时检查。失败按约 1、2、4、8、16、30 分钟退避并带少量抖动。后台停定时器，恢复网络时可提前恢复检查。页面先显示档案，常规刷新不打断模拟。
- `app/engine.js` 与原有 Buchholz、分组和重赛回避逻辑继续用于模拟和验证。用户选择、锁定和撤销存在独立存储。新实赛结果与用户预测冲突时保留预测，并单独显示实赛胜者。已失效的对阵键不会错误应用到新比赛。
- 首页根据已确认日期选择进行中赛事。未来 14 天内的已公告赛事可提前展示。围绕新阶段生成和旧赛况更新，仍保留当前模拟进度。已知时间在比赛卡片显示。备用自定义地址位于「设置 → 高级设置」。

## 授权发布端与构建

GitHub Actions 使用仓库变量 `ELTV_SOURCE_URL` 设置上游，授权密钥只放在 `ELTV_DATA_TOKEN` Secret 中。流程通过 `tools/update-data.cjs` 将 Schema v1 或 `eltv-organizer-v1` 转为版本化静态输出。测试通过后生成 artifact，`ELTV_PUBLISH=true` 时把数据提交到默认分支的 `data/published/current.json`。公开仓库上的 raw URL 可直接充当发布地址。版本连续性依赖仓库保留前一份发布文件。相同数据不生成新版本。

构建者通过环境变量 `ELTV_FEED_URL` 将已经发布的无鉴权 HTTPS 地址写入 APK。留空时启用上述 Wiki 默认源。用户无需填写地址。输入支持未来赛事打开和关闭时间、逐场开赛时间、提供方 ID、五种比赛状态，以及附署名和许可证的 PNG/WebP 小队标。尚无种子的已公告赛事可以先发布元数据，名单确认后再发布种子。已验证种子的更新受一致性检查。 [协议和构建说明](../DATA_AND_SIMULATION.md)

## 测试结果

- Node 单元测试覆盖 25 届赛事重放、现代 Major 对阵和种子参考数据、赛果版本检查、异常响应、缓存恢复、定时和退避、公告赛事及比赛状态。
- Chromium 在干净的浏览器上下文自动请求真实维基百科 REST 数据，获 HTTP 200，修订 `1389427634`，时间为 2026 年 12 月 3 日 17:18:53 UTC。导入 90 个瑞士轮开赛时间，保留内置的 86 场已完成赛果。该修订尚未提供比已有档案更新的赛果。
- 可控发布端测试覆盖首次启动断网、恢复联网、低于 TTL 时切回应用、格式异常、比赛完赛后自动刷新、阶段切换、实赛与预测冲突和重载后保留预测。受控比分仅在测试进程中用于验证。未连接 Android 真机，浏览器检查的是 APK 内的前端资源。

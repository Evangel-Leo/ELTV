# XMajor 技术调查

2026-12-04 UTC，使用匿名 Chromium 和 Playwright 观测公开入口，使用 curl 下载公开资源并进行静态检查。网络附件记录方法、资源类别、地址、响应状态、缓存头和失败原因，已去除临时签名查询参数、Cookie 和响应正文。页面源码和图像留在调查环境，未随 ELTV 交付。 [网络记录](xmajor-network.json) · [公开入口](https://www.bilibili.com/toy/xmajor) · [Bilibili Toy 文档](https://github.com/bilibili/toy)

## 实际加载的资源

| 资源 | 本次观测 | 地址 |
| --- | --- | --- |
| 入口 HTML | 200，`Cache-Control: no-cache` | [主页面](https://www.bilibili.com/toy/xmajor) |
| iframe HTML | 200，`private, no-cache`，外壳指向 `v78688` | [v78688](https://www.bilibilitoy.com/toy/xmajor/54801152871424-v78688/index.html) |
| 历史地址 | `v48343/index.html` 跟随跳转后最终落在 `v78688`。旧 JS 地址返回 HTML，无法比较旧包代码。 | [v48343](https://www.bilibilitoy.com/toy/xmajor/54801152871424-v48343/index.html) |
| 数据脚本 | 200，32 支队伍、排名、阶段种子和赛事元数据 | [data.js](https://www.bilibilitoy.com/toy/xmajor/54801152871424-v78688/js/data.js?v=mx8zrjcw) |
| 应用脚本 | 200，赛果、赛程、对阵引擎和界面 | [app.js](https://www.bilibilitoy.com/toy/xmajor/54801152871424-v78688/js/app.js?v=mx8zrjcw) |
| 排行榜脚本 | 200，Toy 预测提交、查询和统计 | [toy-rank.js](https://www.bilibilitoy.com/toy/xmajor/54801152871424-v78688/js/toy-rank.js?v=mx8zrjcw) |
| 静态资源 | CSS 与队标使用版本化相对路径，已访问的资源返回 `public, max-age=31536000, immutable` | [样式表](https://www.bilibilitoy.com/toy/xmajor/54801152871424-v78688/css/style.css?v=mx8zrjcw) · [队标请求样本](https://www.bilibilitoy.com/toy/xmajor/54801152871424-v78688/assets/teams/spirit.png) |
| PWA 外壳 | manifest 与主站 Service Worker 脚本 | [manifest](https://www.bilibili.com/toy/xmajor/manifest.webmanifest) · [sw.js](https://www.bilibili.com/toy/xmajor/sw.js) |

v78688 的 `data.js` SHA-256 为 `e25945e6284678e1c70604643c7f137d652d980f955b502d59575b050faa90f7`。应用脚本为 `d19242669f68c65933388a32c403450cdb11f4b1fb95a522f4d5bccca0d3e661`。两者已具备可读行号，未做会改变行号的重排。

## 数据路径与更新

- **已验证**。iframe HTML 第 254–256 行按顺序载入数据脚本、排行榜桥接和应用脚本。`data.js` 第 1–16 行把数据声明为全局对象，文件头注明其构建输入来自 HLTV 赛事 9303 的 simulator payload。第 245 行起列出阶段种子。该注释只能说明发布文件所声称的上游来源，历史生成过程未核实。
- **已验证**。`app.js` 第 32–136 行内嵌 87 条比赛结果。每条带阶段、轮次、两队 ID、胜者和逐地图比分。第 168–176 行生成赛果索引。第 180 行起列出北京时间赛程，按同一对阵键查询。队标由本包静态路径提供。比赛名单与赛果分别随 JS 下载。
- **已验证**。正常启动的 84 个请求包含 3 个文档、10 个脚本、35 个 Fetch、2 个 XHR、1 个 CSS 和 33 张图片。未观察到 WebSocket 或独立赛果 JSON。Fetch 中包括 Toy 详情、关联视频、云存储、图标 JSON 和遥测。两条 XHR 来自主站网关，不能据此判断赛果接口。第 3168 行的 Fetch 用于分享图像加载。
- **已验证**。首次加载时拦截全部 Fetch 和 XHR，允许文档、脚本、CSS 和图像请求。iframe 仍显示 32 支队伍、第三阶段及已完成的系列赛比分。待机观察约 10 秒时，未发现额外赛果轮询。该观察仅覆盖本轮浏览器会话。
- **合理推断**。主入口指向新的版本化资源目录时，用户重新打开页面即可收到新快照。应用中的 `tools/sync-results.js` 注释提示赛程有离线构建工具维护。无法确认该工具的具体实现、运行频率、上游权限、部署策略和发布流水线。当前发布包中没有可验证的实时赛事 API。

## 浏览器状态与离线

- **已验证**。`app.js` 第 400–438 行尝试读取和持久化 `pgl-sg26-sim-v6`。配对版本、结果数量、胜者和比分组成版本指纹，指纹变化会丢弃旧本地推演。第 2568–2759 行另有 Toy 云存储处理预测记录。网络上观测到 `/x/toy/storage/get`，查询键与该段代码一致。
- **已验证**。匿名测试的主站上下文只有站点遥测等本地键，IndexedDB 和 Cache Storage 清单为空。iframe 的 LocalStorage 和 Cache Storage 探测返回 `SecurityError`，IndexedDB 返回 `UnknownError`。无法在本环境确认其他浏览器、已登录状态或 B 站 App 容器内对这些存储的访问结果。
- **已验证**。主站 HTML 声明作用域为 `/toy/xmajor/` 的 Service Worker。公开脚本对导航走网络，失败时返回一条离线告知，里面没有赛程缓存。无尾斜线入口断网重载返回 `ERR_INTERNET_DISCONNECTED`。另测带 `/index.html` 的入口时观测到该作用域注册，离线重载前未成功等到 active worker，同样返回断网错误。抓到的包不构成完整离线启动能力的证据。

## 对阵和结果

| 位置 | 观察 |
| --- | --- |
| `app.js` 444–459 | 首轮通常按种子上半区对下半区。第二阶段在名单匹配时使用内置官方首轮签位。 |
| 462–534 | 同战绩组按 Buchholz 和初始种子排序，尝试避免重赛。后期六队分组使用预设配对优先表。 |
| 547–649 | 三胜晋级、三负淘汰，前轮结果决定下一轮对阵。Buchholz 按已遇对手的胜负差加总。生死局和晋级局用 BO3，第三阶段可配置全 BO3。 |
| 573–615、151–164 | 有人工胜者时沿其推演，否则用已记录赛果。手动胜者与实赛不同会隐藏原比分。 |
| 658–715、795–855、1142–1170 | 阶段名单可取官方晋级或上阶段推演晋级。轮标题的完成情况直接读取实赛索引。初次进入默认选择最新启用阶段，后续可以按页切换。 |

ELTV 的默认同步沿用了可验证版本和静态资源即可启动的思路。ELTV 独立实现的数据发布和预测持久化不依赖 XMajor、Toy 存储或该站的队标资源。 [ELTV 数据架构](sync-architecture.md)

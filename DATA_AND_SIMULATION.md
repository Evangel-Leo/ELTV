# ELTV 数据与模拟

3.2 的数据源实测、完赛同步和局内通道部署见 [比分源调查](docs/score-providers.md)。

## 模块与验证边界

| 模块 | 入口 | 职责 |
| --- | --- | --- |
| 赛事档案 | `tools/bundle-data.cjs`、`app/bundled.js` | 将原有 25 届赛事和赛果从历史档案转换成版本化数据。运行时不用访问旧页面。 |
| 数据仓库 | `app/data.js`、`MainActivity.java` | 验证 JSON，检查版本及比赛可重放性，保存最近一次有效数据。Android 通过 HTTPS 取 JSON，网页用 Fetch。 |
| 配对 | `app/engine.js` | 根据赛事配置、局部赛果、种子及锁定状态计算瑞士轮、小组赛、附加赛和淘汰赛。 |
| 概率 | `app/analysis.js` | 以同一个配对引擎完成每次抽样，配对的 What-if 分支共享随机流。 |
| 单场接口 | `app/match-context.js` | 提供赛事及比赛 ID、赛段、赛制、队伍、开赛时间、第三方比赛 ID 和真实或模拟结果。未来可以在此上下文旁接入地图池及逐图 BP 策略。 |

六届 CS2 Major 的已知瑞士轮使用各自种子和逐场历史结果测试。测试会移除预先排好的对阵，再逐轮比对引擎输出。更早的赛事按真实档案逐届验证正赛和领奖台。其中早期抽签、队伍互评和历史 Elo 的反事实分支沿已录签位或近似初始顺序重排，现场随机签位无法验证。

Monte Carlo 以实赛、手选及锁定的概率结果为条件。普通重新模拟仅替换未锁定的概率结果。What-if 固定目标赛果后重算后续晋级路径，比较其他队伍的概率差，单位为百分点。双方都具备经数据源声明的 Elo 时才使用 Elo，其他比赛使用弱种子先验。BO3、BO5 用独立地图的系列赛公式。没有地图表现模型时，得到的是当前模型的估计概率。第一场比赛就已确定的历史流程会产生 0% 或 100% 结果。图表按当前已知参赛阵容的瑞士轮统计。

## 数据来源

| 来源 | 合适用途 | 接入决策 |
| --- | --- | --- |
| 赛事主办方规则、赛程公告和授权 JSON | 对阵、直邀队伍、种子、BO 赛制与正式比分 | 优先。将赛事规则和已确认种子一起维护。PGL 公开赛事页适合作为规则引用，尚未确认可作为长期使用的公开 JSON API。 |
| Valve 官方 VRS 与 Major 规则 | 核对官方排名和逐届晋级规则 | 只作核对。排名本身无法代替参赛名单和每场赛果。 |
| PandaScore Fixtures | 可用低成本计划获取赛程和赛果 | 可选。公开分发前核对许可证及原始数据再分发条款。单独的赛段、种子和比赛签位仍须主办方确认。 |
| LiquipediaDB | 赛程和百科赛段资料 | 可选。根据 API 条款申请相应许可，满足缓存和署名要求。 |
| HLTV | 现有离线档案的来源标注 | 新同步流程未接入 HTML 抓取。公开条款限制自动抓取。 |

[Valve 规则](https://github.com/ValveSoftware/counter-strike_rules_and_regs/blob/main/major-supplemental-rulebook.md) · [Valve VRS](https://github.com/ValveSoftware/counter-strike_regional_standings) · [PGL 新加坡 Major](https://www.pglesports.com/cs2/pgl-major-singapore-2026/) · [PandaScore 计划](https://developers.pandascore.co/docs/plan-reference) · [PandaScore 条款](https://www.pandascore.co/terms-and-condition) · [Liquipedia API 条款](https://liquipedia.net/api-terms-of-use) · [HLTV 条款](https://www.hltv.org/terms)

## 发布协议

ELTV 3.1 首次启动使用内置档案，随后自动查询英文维基百科 REST 接口补充新加坡 Major 瑞士轮赛程。构建者可预置授权的 HTTPS JSON 发布地址，用户也可在「设置 → 高级设置」更换备用数据源。同步含版本校验、缓存、过期检查和失败回退。默认源详情和覆盖范围见 [零配置同步](docs/sync-architecture.md)。

优先让发布端输出 `data/preview-snapshot.json` 所示协议。它包含 `schemaVersion: 1`、递增整数 `version`、数据取样时间 `generatedAt`、`source` 和 `events`。每个 Swiss round 中的记录是 `[teamA,teamB]` 或 `[teamA,teamB,scoreA,scoreB,bestOf?]`。赛程字段可使用赛段、轮次及按字典序排列的队伍 ID 构成的键，例如 `1:1:A:B`。远程接口版本升级必须保持旧赛果的可重放性。真实赛果的单场比分可修订，不能在普通更新中将已完赛的比赛抹去。

规范化导入也接受主办方或有授权数据代理的 `eltv-organizer-v1` 格式。顶层字段为 `format`、`source`、`generatedAt`、`events`。每届赛事提供原有元数据、`teams`、已验证的 `format`、`rulesSource`，以及下面两组数组：

- `entrantSeeds[]` 的每项包含 `teamId`、从 1 开始的 `stage` 与 `seed`。新进入赛段的直接种子必须成组完整提供。
- `fixtures[]` 的每项包含 `stage`、`round`、该轮从 1 开始的 `slot` 和 `teams`。有真实比分时填 `score:[a,b]`，可选 `bestOf`、`startsAt` 和外部 `id`。未公布对阵不构造参赛队占位赛果。淘汰赛 slot 1 与 2、3 与 4 分别晋级至两场半决赛。

当前支持的赛事类型由 `app/data.js` 的 `formats` 声明。存档赛事更新遵循各届已验证的规则。导入器会重放每个已完赛记录，并核对名单、BO 规则和现代 Swiss 阶段中已经可以独立排出的对阵。数据发布人需确认来源的分发许可。

独立获取和更新流程位于 `.github/workflows/update-tournament-data.yml`。设置 GitHub 仓库变量 `ELTV_SOURCE_URL` 指向有权访问及发布的数据源。API 如需令牌，使用 GitHub Secret `ELTV_DATA_TOKEN`。流程先运行测试并上传已验证的 JSON artifact。仅在经过许可且明确设置 `ELTV_PUBLISH=true` 后，默认分支才发布 `data/published/current.json`。在 APK 中配置发布后的 HTTPS URL，无需提供令牌。本工作区没有已连接的数据发布仓库或已授权的实时供应方，因此流程在本地和预览环境验证，未发布到 GitHub。

```sh
node --test tests/*.test.cjs
node tools/update-data.cjs data/preview-snapshot.json /tmp/validated-eltv.json
```

## 构建 Android APK

使用 JDK、Android SDK Platform 35、Build Tools 35.0.0、`zip` 和 `esbuild`。设置 `ANDROID_SDK_ROOT` 后在项目根目录运行以下命令。首次构建会在 `build/` 中生成本地开发签名。源码包不含发布用签名，要升级同包名的已安装版本，请使用同一签名构建的 APK。

```sh
tools/build-android.sh out/ELTV.apk
```

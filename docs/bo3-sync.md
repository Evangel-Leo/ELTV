# ELTV 3.3 新加坡 Major 完赛同步

本版预置 BO3.gg 的公开比赛列表，Android 端直接请求 HTTPS，无需登录、密钥或额外发布服务器。同步走现有前台检查、5 分钟赛事期轮询、版本缓存及失败退避。维基百科和内置档案继续提供候补数据。设置中未更改的用户无需操作。

只导入新加坡 Major（BO3.gg 赛事 ID 4226）中能校验为第三阶段或淘汰赛的**已完赛系列赛结果**。需要吻合赛事、阶段时间、双方队伍、唯一签位、BO 规则和胜者。已有已验证结果遇到相反比分时保留原结果。局内比分不会进入完赛模块。该配置在新加坡站结束后停止轮询，已缓存的赛果可继续使用。

BO3.gg 的公开使用规则允许在保留有效网站链接的条件下转载站内材料。客户端仅取所需的比赛事实，没有复制页面素材、图片或博彩字段。赛程页脚保留了指向 BO3.gg 赛事页的可点击来源链接。该 API 为前端公开 JSON，未发现跨域浏览器访问支持，Android 使用原生 HTTPS 请求。 [BO3.gg 使用规则](https://bo3.gg/wiki/use-of-services) · [赛事页](https://bo3.gg/tournaments/pgl-major-singapore-2026)

验证日期为 2026 年 12 月 4 日。匿名 HTTPS 请求返回 200。用实际响应回放安装包，导入了 **FUT 2–1 Spirit** 和 **Aurora 2–0 100 Thieves**。第三阶段第三轮的 FURIA 对 1win 未在该响应中出现已完赛记录。浏览器测试从 APK 提取的资源运行，模拟 Android JS 桥接。Android 真机未验证。

PandaScore 的 `GET /csgo/matches/upcoming`、`GET /csgo/matches/running` 和 `GET /csgo/matches/past` 匿名实测均返回 403，正文是 `Token is missing`。上一版交付的发布器仍可在部署者取得授权后，用其中的完赛接口补充数据。 [PandaScore 文档](https://developers.pandascore.co/docs/introduction) · [使用条款](https://www.pandascore.co/terms-and-condition)

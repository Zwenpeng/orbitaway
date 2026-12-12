<div align="center">

# 请假宇宙 · OrbitAway

**向地球请个假。**

写下一件烦心事，领一张星际登机牌。旁边的座位，留给你想带走的人。

**[立即登机 ↗](https://zwenpeng.github.io/orbitaway/?lang=zh)** · [领取一张被窝星云同行票](https://zwenpeng.github.io/orbitaway/?lang=zh#join/ZZZ/2e1d) · [下载单文件离线版](https://github.com/Zwenpeng/orbitaway/releases/latest/download/OrbitAway.html) · [English](README.md)

[![播放《向地球请个假》中文短片，时长 1 分 05 秒](assets/film-poster.jpg)](https://zwenpeng.github.io/orbitaway/watch.html)

**[观看中文短片](https://zwenpeng.github.io/orbitaway/watch.html)** · [下载 1080p 原片](https://github.com/Zwenpeng/orbitaway/releases/download/v1.1.0/OrbitAway-zh.mp4) · [领取片中的 14B 邻座](https://zwenpeng.github.io/orbitaway/?lang=zh#join/ZZZ/qglc/2) · [查看操作动图](docs/demo-zh.gif)

</div>

> **“快下班了，老板说再开个会。”**
>
> 一只鹦鹉会替你参会。它只会说一句“今天先到这儿”。
>
> **地球 → 准点落日星**　去沙滩上写下明天的待办，潮水负责点选“全部完成”。

## 不想打字也能出发

- **[今日盲航](https://zwenpeng.github.io/orbitaway/?lang=zh#daily)** 每个本地日期开一趟神秘航班。连续九天登机，刚好逛完九颗星球。
- **[星际休息舱](https://zwenpeng.github.io/orbitaway/?lang=zh#lounge)** 可以选 1、3 或 5 分钟。每颗星球有不同的三步小活动，环境音按需开启。切到其他标签页仍会计时，关掉休息舱会结束本次休息。完成后护照上会亮起一枚金色星章。
- **[写张明信片](https://zwenpeng.github.io/orbitaway/?lang=zh#postcard)** 选一颗星球，写下收件人、署名和留言，保存为 1200 × 900 的图片。支持系统分享的设备还可以直接分享图片。朋友扫描主票明信片上的二维码，就能领取同一趟航班的邻座。

## 挑一趟航班

| 想暂时放下的事 | 目的地 | 当地玩法 |
| --- | --- | --- |
| 老板又让我改一版 | EOD 准点落日星 | 把工作交接给一只睡着的橘猫 |
| 又有 99 条未读消息 | DND 失联群岛 | 在珊瑚邮局潜水，红点都是小丑鱼 |
| 今天真的好困 | ZZZ 被窝星云 | 请值班猫替你数星星 |
| 论文写不动了 | TBD 明日再写星 | 到废稿坡滑雪，写得越多，雪道越长 |
| 好想念一个人 | BAY 回声海 | 对着海面喊自己的名字，听鲸群回答“在” |
| 刚发工资就没了 | BUN 面包自由星 | 用一声叹气换一篮黄油卷 |
| 我该选哪条路 | MAY 迷路许可星 | 先坐火车，下车再填目的地 |
| 快气炸了 | POP 气泡火山 | 去汽水厂给刚才那一肚子气取个名字 |
| 每天都一样 | DAY 星期八 | 认领小时候最想玩的那个下午 |

[![九颗星球的旅行海报](assets/atlas.webp)](https://zwenpeng.github.io/orbitaway/?lang=zh)

保存一张 **1080 × 1840** 的长图，就能带走登机牌、一日攻略、当地规定和返程纪念品。朋友扫描主票上的二维码，或打开你复制的邀请链接，就能拿到相同航班、同一排的 B 座。护照可以收集九枚印章。

早、中、晚的活动都可以单独更换，航班和座位保持不变。点“收藏此票”后，可以在护照里找回原来的航班、座位和行程。修改会同步到收藏，已分享的链接保留当时的行程。

## AI 做了什么

项目用 [808 条中英文短句](models/examples.mjs) 训练多分类逻辑回归模型。[构建脚本](scripts/train.mjs) 在本地完成训练，网页用[字词特征](src/router.js)推断主题。第二个明显的主题会影响纪念品。线索很少时会派出惊喜航班。

攻略从[双语故事库](src/worlds.js)中组合，每颗星球有八种行程。部分场景会触发[专属塔台回信](src/flight.js)。全程无需账号或 API Key。模型对反讽、冷门说法和复杂语境可能判断不准，可以点“换个星球”。

网页只请求静态资源。烦心事原文保留在当前页面内存。护照只在本机保存星球印章、休息星章和主动收藏的票号与行程选项。浏览器禁用存储时，这些记录只在本次访问期间有效。清空护照会同时清除三类记录。

明信片的姓名和留言会印在图片上，关闭编辑器后不保存草稿。邀请链接和主票二维码包含目的地、票号及调整过的行程选项，看到的人可能猜到相关主题。同行票可以重复领取，B 座的二维码指向首页。所有航班均为虚构。

## 本地启动

安装 Node.js 22 或更高版本，克隆仓库后运行以下命令。

```sh
npm ci --ignore-scripts
npm start
```

访问 [本机航站楼](http://127.0.0.1:4186)。修改文件后执行 `npm run build` 刷新静态目录。

- `npm test` 检查主题匹配、同行票解析、相邻座位和换票逻辑。
- 保持服务运行，另开终端执行 `npm run test:browser`，用本机 Chrome 测试中英文布局、海报、二维码和隐私。
- `npm run offline` 生成可双击打开的 `output/OrbitAway.html`，执行 `npm run test:offline` 可做断网测试。扫码领取同行票时需要联网。

部署自己的版本时，请一并修改 [线上地址](src/assets.js)、海报页脚、分享元数据和二维码测试。

## 下一站去哪儿

欢迎[提议一颗新星球](https://github.com/Zwenpeng/orbitaway/issues/new?template=planet.yml)，写一条好玩的当地规定。GitHub 议题公开可见，请用虚构例子。

[MIT 许可证](LICENSE) · [插画、字体和第三方声明](NOTICE.txt)

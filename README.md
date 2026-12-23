# 美式体育日报

NFL 和 MLB 中文体育日报，有电脑网页、手机网页和安卓 App。纯 HTML、CSS 和 JavaScript，不用安装依赖，双击就能打开，也能装成 Chrome 或 Edge 插件。

课堂作业项目，不作商用。

## 两个版本

| 文件夹 | 样式 |
| --- | --- |
| `classic-red/` | 红白门户版，分三张网页：`index.html` 总首页，`nfl.html` 橄榄球站，`mlb.html` 棒球站。两个分站都有首页、比赛中心、单场数据统计、资讯、论坛、赛程、战绩排行、数据排名、球队、球员和搜索，橄榄球站另有选秀 |
| `us-dark/` | 黑色美国版：比分卡片、头条大图、首页球员打分、ESPN 新闻信息流 |

两版功能相同的部分：实时比分、赛程赛果、排行、比赛得分表、横向对比柱状图、球员打分和评论、直播入口。

`classic-red/m.html` 是手机网页版，两个联盟在同一张网页里；手机打开电脑版网址会自动转过去，在“我的”里可以换回电脑版。

## 打开

- **在线看**：<https://lukeerr.github.io/us-sports-daily/>。仅作课堂展示，设置了不让搜索引擎收录。在 `us-dark/` 或 `classic-red/` 后面加 `?public`，可以切换到不显示 ESPN 照片、头像、新闻图和队标的版本。
- **直接看**：下载仓库，双击任一版本里的 `index.html`，建议用 Chrome。
- **装成插件**：打开 `chrome://extensions`，开启“开发者模式”，点“加载已解压的扩展程序”，选择 `classic-red` 或 `us-dark` 文件夹。
- **安卓 App**：下载 [`android/us-sports-daily.apk`](https://lukeerr.github.io/us-sports-daily/android/us-sports-daily.apk)，安卓 8 及以上。App 里装的就是手机网页版，比分和图片打开时联网读取。
- **苹果手机**：用 Safari 打开手机网页版，点分享，再点“添加到主屏幕”。
- **打包**：运行 `python3 tools/build.py`，在 `dist/` 里得到单文件网页和插件压缩包。

改红白版页面结构时只改 `nfl.html`，再运行 `python3 tools/pages.py` 生成 `mlb.html`。安卓 App 用 `sh android/build.sh` 打包，需要的软件和签名文件写在脚本开头。

## 测试

需要 Node.js：`sh tests/run.sh`

## 主要文件

| 文件 | 作用 |
| --- | --- |
| `app.js` | 页面逻辑、栏目切换、战报生成、自动刷新 |
| `story.js` | 战报标题和正文 |
| `center.js` | 比赛中心和单场数据统计（只在 `classic-red`） |
| `data.js` | 战绩排行、数据排名、赛程、球队、球员、选秀和搜索（只在 `classic-red`） |
| `bbs.js` | 资讯、论坛和帖子（只在 `classic-red`） |
| `portal.js` | 总首页（只在 `classic-red`） |
| `m.html`、`m.js`、`m.css` | 手机版的页面、逻辑和样式（只在 `classic-red`） |
| `android/` | 安卓 App 外壳和打包脚本 |
| `live.js` | ESPN 实时比分和排行，腾讯体育直播间编号 |
| `mlb.js` | MLB 赛程赛果和离线备用数据 |
| `match.js` | 得分表、对比柱状图、打分和评论 |
| `gamephoto.js` | 单场统计和现场图地址 |
| `photo.js` | 没有现场图时，从维基共享资源找资料图 |
| `news.js` | ESPN 新闻列表（只在 `us-dark`） |
| `snapshot.js` | 断网时显示的 NFL 备用数据 |

## 说明

- 打分、评论、发帖和回复只保存在当前浏览器里，不会上传。
- 腾讯体育直播间编号读取于 2026-12-22，第 18 周和季后赛需要以后补充。
- ESPN 接口是非官方的公开接口，可能随时变动。

## 数据和版权

- 赛程历史数据来自 [nflverse](https://github.com/nflverse/nfldata)；实时比分、统计、新闻和图片来自 ESPN。仓库里不保存任何比赛照片、球员头像或队标，页面打开时才从原网站加载，版权归原权利人所有。
- 字体为 [Noto Sans SC](https://github.com/notofonts/noto-cjk) 和 [Barlow Condensed](https://github.com/jpt/barlow)，使用 SIL Open Font License 1.1，全文见 `OFL-NotoSansSC.txt` 和 `OFL-BarlowCondensed.txt`。网页只带用到的字，由 `tools/fonts.py` 生成。
- 本项目与 NFL、MLB、ESPN、腾讯体育、虎扑、Bleacher Report 均无关联。公开发布或商用前，需要另外取得数据和图片授权。

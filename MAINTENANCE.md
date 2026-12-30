# 博客维护指南

程序员苏禾的个人博客，基于 [VuePress 2](https://vuepress.vuejs.press/) + [vuepress-theme-hope](https://theme-hope.vuejs.press/) 构建，纯静态、无数据库，通过 GitHub Actions 部署到 GitHub Pages。

## 本地开发

```bash
npm install        # 安装依赖
npm test           # 测试计时器、专注记录、地图和互动实验，部署环境为 Node.js 22
npm run docs:dev   # 启动本地预览，默认 http://localhost:8080
npm run docs:build # 构建，产物在 docs/.vuepress/dist
npm run docs:check # 构建后检查站内链接、静态资源、分享图和 RSS 内链
```

## 目录结构

```
docs/
├── .vuepress/
│   ├── config.js      # 站点配置（主题、导航、插件）
│   ├── components/    # 页面、文章布局、工具与筛选组件
│   ├── data/updates.js # 项目发布与站点更新记录
│   ├── data/places.js  # 公开的旅行地点
│   ├── githubActivity.js # 刷新 GitHub 贡献快照
│   ├── feed.js        # 合并文章和动态，生成 RSS
│   ├── styles/        # 主题色、全站样式和工具表单
│   └── public/        # 头像、日夜插画和项目截图
├── README.md          # 博客主页
├── updates.md         # 近期动态和订阅入口
├── projects.md        # 我的项目
├── tools.md           # 工具箱
├── tools/             # 各工具详情页
├── links.md           # 开发导航
├── photos.md          # 照片墙
├── focus.md           # 全屏湖景与番茄钟
├── lab.md             # 湖畔实验室
├── cabin.md           # 留言墙、时光邮局、访客成就
├── year.md            # 年度报告
├── footprints.md      # 旅行地图、贡献热力图、项目时间线
├── intro.md           # 关于我
└── posts/             # 文章（Markdown）
```

## 维护首页

- 首页「养猫」或 `/?cat=1` 打开像素猫。摸摸和喂食积攒亲密度，3 颗心解锁跟随，6 颗心解锁围巾。进度、睡眠和装扮仅保存在本机 `SUHE_LAKE_CAT`，不记录鼠标位置。原来的「跟我逛逛」仍可使用。

- 湖景、成都时间和小猫推荐在 `components/LakeWelcome.vue`。修改 `stops` 可调整推荐，`colors` 提供日夜色卡。色块链接用 `/tools/color.html?hex=1371d8` 这样的六位色值。替换湖景时请保持 3:1 比例和日夜构图一致，并核对猫的位置。动效遵循系统减少动态设置，手动暂停会保存到 `SUHE_LAKE_PAUSED`。
- 首页和项目页共用 `components/MyProjects.vue` 的项目列表，前三项会在首页展示。官网使用 `link`，GitHub 发布仓库使用 `repo`。截图放在 `public/projects/` 下，`preview` 用于大图，`thumbnail` 用于首页缩略图。
- 小猫和「谁是卧底」项目卡共用 `components/SpyDemo.vue` 的单人试玩。每局的 `hints` 按四只猫的顺序填写，`spy` 是拿到不同词的小猫序号，从 0 开始。
- 首页优先展示最近收藏的四个工具，空位按 `data/tools.js` 中的顺序补齐。每项的 `key` 对应 `docs/tools/<key>.md`，`aliases` 同时用于工具箱和全站搜索。工具组件放在 `components/tools/` 下并以 `Tool.vue` 结尾，由 `client.js` 按文件名自动注册、按需加载。收藏只在当前浏览器的 `VUEPRESS_TOOL_FAVORITES` 中保存工具标识。
- 开发导航的文档清单在 `data/links.js` 中的 `docs` 数组。首页优先显示最近收藏的六份文档，按 `shortcuts` 去重补齐。图标在 `public/links/`，来源与许可见 [Devicon 授权文件](docs/.vuepress/public/links/LICENSE.txt)。全站搜索会同时索引文档说明和动态记录。
- 文档与工具共用 `components/useFavorites.js`。文档收藏保存在 `VUEPRESS_LINK_FAVORITES` 中。两类收藏都能同步到同一浏览器里打开的其他同源标签页。浏览器禁用写入时，收藏在当前标签页刷新前可用。
- 首页显示文章列表的前两篇，使用 `components/ArticleCard.vue` 展示封面、阅读时长和本机阅读进度。个人简介和签名在 `docs/intro.md`，技术栈在 `components/AboutMe.vue`。
- 组件、样式和静态资源路径均相对于 `docs/.vuepress/`。插画制作和项目截图来源见[视觉素材说明](docs/.vuepress/artwork.md)。

## 快捷指令与实验室

- 点击导航栏搜索或按 `⌘ / Ctrl + K` 打开 `CommandPalette.vue`，通过方向键选择，回车执行，Esc 关闭。页面和指令别名在 `components/commands.js` 和 `CommandPalette.vue`。工具和城市直接读取数据清单。全文结果来自 SlimSearch 的 Worker，保留原有小节链接。
- `/lab.html` 默认展示湖面倒影。`?demo=star` 进入流星轨迹，`?demo=js` 进入 JavaScript 沙箱。实验室和年度报告都使用 `article: false`，不会作为文章列出。首页入口在 `BlogHome.vue`。
- 湖面和流星都能通过 `Wallpaper.vue` 截取当前画面。可以左右调整取景，保存 2560×1440 电脑壁纸、1080×1920 手机壁纸或原比例全景 PNG。关闭后恢复先前的播放状态。

## 湖畔小屋

- `/cabin.html` 是星光留言墙。默认将留言保存在当前浏览器的 `SUHE_STAR:` 下，本机留言可单独删除。选择公开留言后，点击确认链接会把填写的文字带到 GitHub，访客登录并在 GitHub 提交 Issue 才会公开发布。站点不代发，也不需要写入令牌。
- 留言墙通过 GitHub 搜索接口读取本仓库最近 100 条匹配结果，仅展示标题以「【湖畔星光】」开头、正文 1 到 140 字、处于打开状态的 Issue。关闭对应 Issue 即可下墙，GitHub 搜索索引可能延迟。留言按纯文本显示，不解析 HTML 和 Markdown。访问失败时本机星星仍可用。
- 敲三次留言墙上的月亮，开启「小船接星星」。用鼠标、触屏或方向键移动，空格暂停或继续。20 秒结束时将最高分写入本机 `SUHE_STAR_SCORE`。
- `/cabin.html?view=mail` 是时光邮局。信件仅以明文保存在当前浏览器的 `SUHE_LETTER:` 下，到指定日期的本地零点后可以拆阅。日期限制只作用于界面，同设备用户可读取浏览器数据。清除网站数据会丢失信件。没有邮件投递或跨设备同步功能。
- `/cabin.html?view=badges` 查看访客成就。勋章信息在 `components/cabin.js` 的 `badges` 清单中。调用 `award(id)` 触发，`CabinStatus.vue` 将首次解锁日期保存到 `SUHE_BADGE:` 下。夜读者要求当地时间 22 点到次日 5 点，在可见标签页里阅读动态或博文 10 秒。

## 湖畔专注

- 首页和专注页共用 `useLakeScenery.js`。原景、细雨、落雪、闪电、萤火虫、流星雨由访客手选，保存在 `SUHE_LAKE_WEATHER`，无需定位。手动暂停或系统偏好减少动态时，天气画布保留静态画面。
- 四季按成都月份自动切换。天气菜单支持固定春樱、夏夜、秋枫、冬雪或关闭季节装饰。选择保存在 `SUHE_LAKE_SEASON`，可与天气叠加。

- `components/LakeFocus.vue` 提供专注、短休和长休三种模式，默认分别为 25、5 和 15 分钟，可设置 1 到 120 分钟。完成四轮专注后提示长休，下一阶段由读者手动开始。
- `components/focusTimer.js` 在每个 Vue 应用中创建一个计时器，`FocusStatus.vue` 在其他页面显示倒计时。切到其他标签页时，剩余时间会显示在博客标签页的标题上。使用截止时间校准，`sessionStorage` 的 `SUHE_FOCUS_SESSION` 保存当前标签页的进度与设置。
- 「跟随计时」默认关闭。启用后复用 `MusicPlayer.vue` 的播放位置和音量，开始计时播放，暂停和到点时暂停。刷新只恢复计时，音乐需要手动开启。
- 右上角的专注记录按本地截止日期统计今天和近七天的完整专注轮次与分钟数。休息和提前重置不计入。每轮单独保存在 `localStorage` 的 `SUHE_FOCUS_ROUND:` 键下，七天窗口只筛选图表。浏览器禁用存储时，本页仍能临时记录。
- `/focus.html?forest=1` 打开专注森林。每轮种一棵树，每 8 棵组成一片林地。之后完成 1 轮长成小树，3 轮长成大树。历史和树共用记录，确认清除后会同时移除两者，正在进行的计时不受影响。旧版已过期删除的记录无法恢复。

## 数字足迹

- 可在 `data/places.js` 的地点上补充 `story`（公开旅行短文）和 `visitedAt`（首次到访日期，格式为 YYYY-MM-DD）。未填写时省略相关内容。城市明信片取自相应的区域轮廓，底图数据加载失败时仍可导出风景卡。访客写的明信片内容只在本次制图时使用。
- `/year.html` 按日历年汇总已有的动态、带日期的文章和 GitHub 贡献，可用 `?year=2026` 选择已有记录的年份。GitHub 快照滚动覆盖近一年，页面标出当年实际覆盖区间。快照以外的月份显示为缺失。仅有明确首次到访日期的地点进入年度记录，累计足迹保留全部公开城市。
- `data/places.js` 维护公开地点，首项是默认选区。`name` 要唯一，`fullName` 用来匹配行政区全称并传给高德，`region` 用于分组，`link` 和 `linkText` 可指向游记。WGS84 代表点取自 [GeoNames](https://www.geonames.org/)（[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)），自治州使用州府。只在点击[高德单点标注](https://lbs.amap.com/api/uri-api/guide/mobile-web/point)时打开高德，不读取账号或设备定位。
- `TravelMap.vue` 管理选区、省市筛选与分享。`RegionMap.vue` 从站内加载 `public/maps/regions.json` 和 `relief.webp`，按行政区轮廓点亮足迹，地名置于区域内侧。点亮代表到访过该市州，实际停留点和线路不公开。分享如 `/footprints.html?place=三亚`，直线距离使用代表点计算。
- 增删地点或修改名称后，在仓库根目录为 Python 3 创建临时环境，执行 `python -m pip install shapely==2.1.2`、`python scripts/build-atlas.py /tmp/suhe-atlas` 和 `npm test`。第一次运行会用 curl 下载 [geoBoundaries gbOSM](https://www.geoboundaries.org/api#osm) 和 [Natural Earth](https://www.naturalearthdata.com/) 数据，后续复用本地目录。常规构建无需 Python 或地图服务密钥。与源码一并提交更新的区域数据，保留 OpenStreetMap 署名、ODbL 许可及数据下载入口。
- 地形文件仅在调整范围或分辨率时按 `scripts/build-relief.mjs` 注释重新生成。投影采用 Web Mercator，两份脚本的范围必须一致。若修改北界，还应同步更新 `components/placeMap.js` 中的比例尺计算。
- `node docs/.vuepress/githubActivity.js` 刷新 `data/githubActivity.json`。部署工作流在构建前读取 XP-WW 的公开贡献日历，校验日期和总数，读取失败沿用仓库快照。普通本地构建和读者访问不会触发抓取。手动刷新后可将快照随源码提交。
- 项目时间线读取 `data/updates.js` 中类型为「项目发布」的记录。标题用「项目名 v版本号 发布」格式，图标在 `components/ProjectTimeline.vue` 中按仓库名匹配。

## 照片墙

- 发布或编辑照片时可手动添加拍摄年月或日期。也可在 `photos/海边.jpg.date.txt` 中只写 `YYYY-MM` 或 `YYYY-MM-DD`。留空不推测日期，也不读取 EXIF 拍摄时间。
- 多张照片时支持按年月和城市筛选，例如 `/photos.html?month=2026-12&city=成都`。可用 `unknown` 筛出未标注项目。幻灯片每 5 秒切换，P 键暂停或继续，方向键翻页，Home 和 End 跳至首尾，Esc 退出。仅一张时保留大图与全屏，隐藏筛选和轮播。

- 站长发布或编辑照片时可选公开足迹中的地点。也可在照片旁放置同名的 `.place.txt` 文件，例如 `photos/海边.jpg.place.txt` 中只写 `三亚`。地图会展示该城市关联的照片，照片大图也可以跳回城市。清除地点即可解除关联。不会从照片元数据推断地点。
- **站内发布** · 打开[站长入口](https://blog.xpww.cn/photos.html?admin=1)，点击「站长登录」。普通访客打开照片墙时看不到管理入口，知道入口地址也需要验证。
- 首次使用时以 XP-WW 身份[创建细粒度令牌](https://github.com/settings/personal-access-tokens/new?name=Blog+photos&target_name=XP-WW&contents=write&expires_in=30)，选择 **Only select repositories**，只勾选 **XP-WW.github.io**，设置 **Contents → Read and write**，保留 GitHub 自动添加的 Metadata 读取权限。令牌能写入整个仓库，请用密码管理器保管，切勿写入代码、网址或聊天信息。
- 令牌仅用于浏览器直连 GitHub API。验证账号 ID 和仓库权限后即可选择照片、预览、修改标题并确认公开发布。站内导航可复用验证，退出、整页刷新或关闭标签页后需重新输入。若令牌泄露，请在 [GitHub 设置](https://github.com/settings/personal-access-tokens) 中撤销。
- 站内发布每次选择一张不超过 25 MB 的 JPG、PNG 或 WebP，自动去除原片元数据，缩放至最长边不超过 2400 像素，透明区域填白，以 JPG 提交到 `main` 分支的 `photos/标题.jpg`。同名文件不会被覆盖。等待 GitHub Actions 部署完成后刷新页面即可查看。
- 上传时可填写一句话描述，最多 100 字。照片和描述一次提交。登录后点开已发布的照片，可添加、修改描述，清空后保存即可移除。照片墙最多显示两行描述，点击大图查看全文。
- 照片墙只展示站长发布的照片。通过 [GitHub 上传入口](https://github.com/XP-WW/XP-WW.github.io/upload/main/photos) 或在仓库根目录的 [photos/](photos/) 中添加 JPG、PNG 或 WebP 并提交到 main 分支。文件名会显示为标题。
- VuePress 构建时使用 sharp 生成最长边 800 像素的缩略图和 2400 像素的大图，保留图片方向并去除元数据。公开仓库仍会保留原件，上传前请检查隐私信息。本地开发时增删图片后需重启预览。
- 空相册展示日夜插画。发布照片后改为画廊，点击照片查看大图，支持方向键、左右滑动和底部缩略图切换。
- 单张大图链接通过 `?photo=文件名` 定位。「复制链接」会去掉站长入口等其他参数。文件改名或移除会使旧链接失效，访问时会提示并展示相册。

## 动态与订阅

- 在 `docs/.vuepress/data/updates.js` 手动维护项目发布和站点更新，时间使用带时区的 ISO 8601 格式。项目发布链接指向对应的 GitHub Release，构建时无需请求 GitHub。
- 构建时自动合并带日期的文章，按时间倒序显示。首页展示最近四条，动态页可按类别筛选，`/rss.xml` 收录最近三十条。文章摘要取自 `description`。
- 设置 `article: false` 或 `draft: true` 会将页面从文章列表、动态和订阅源中排除。页面仍会构建，请勿用这两个字段隐藏私密内容。
- 文章默认使用主题的阅读布局，附带阅读进度条、复制链接和 RSS 入口。自定义了 `layout` 的文章沿用指定布局。`ReadingSettings.vue` 只调整正文段落和列表，字号与行距保存在本机的 `SUHE_READING_SETTINGS`。照片墙和项目页各自提供大图查看，主题的全站 PhotoSwipe 已关闭。
- 长文按路径在当前浏览器的 `localStorage` 中记录阅读比例，8% 后开始保存，读到 98% 清除。再次进入时可继续或清除，带章节锚点的链接优先跳到对应章节。分享卡片使用 `config.js` 的 `shareImages` 与文章自定义封面。
- `/article/` 使用 `ArticleShelf.vue`，提供全部文章、继续阅读和我的收藏。读者可在文章列表和文末切换收藏，浏览器按 `SUHE_BOOKMARK:文章路径` 保存。站长通过 `star: true` 指定的星标文章仍在 `/star/`。

## 如何写文章

在 `docs/posts/` 下新建 `.md` 文件，文件头写 frontmatter：

```yaml
---
title: 文章标题          # 必填
date: 2026-12-25        # 必填，影响排序和时间轴
category: 前端          # 分类，支持数组写多个
tag: [Vue, TypeScript]  # 标签
interactive: true      # 提供可运行示例时添加，首页会显示「可运行」
listCover: /lakeside-night.webp  # 可选，文章列表和分享用图，正文开头不重复显示
listCoverAlt: 月夜的像素湖面倒影   # 分享卡片图片说明
star: true              # 加入星标文章列表（可选）
sticky: 100             # 置顶（可选，数字越大越靠前）
---

正文第一段……
<!-- more -->          <!-- 摘要分隔符，之前的内容显示在列表页 -->
```

普通页面（如「关于我」）若不想出现在文章列表，加 `article: false`。

需要可编辑的 JavaScript 示例时，在摘要分隔符后插入组件即可。

```vue
<script setup>
import CodeRunner from '@source/.vuepress/components/CodeRunner.vue'
const example = 'console.log(6 * 7)'
</script>

<CodeRunner id="multiply" :code="example" />
```

示例只运行同步 JavaScript。读者点击运行或按 Ctrl / ⌘ + Enter 后，沙箱页面创建临时 Worker，限制联网与页面访问，2 秒超时。代码限 8192 个字符，日志最多 80 行、4096 个字符。需要 Canvas 动效时，可参考 `PixelLake.vue` 的做法，由组件负责绘图，`waveFormula.js` 只解析约定的数学表达式。

每篇只放一段示例时可省略 `id`。放多段时请逐段指定不同的稳定标识。JavaScript 草稿按文章路径和标识保存在标签页的 `sessionStorage` 中，恢复后不会自行运行。点击重置或更新原示例都会清除对应草稿，运行中可按 Esc 停止。

`SpringStar.vue` 的模拟和曲线共用 `spring.js`。分享链接只读取整数参数 `k` 和 `c`，分别对应弹力和阻尼。改动模拟算法时请同步检查 `tests/spring.test.mjs`。

## 像素画工坊

- 可用 `<PixelTool inline />` 在文章中嵌入[像素画工坊](docs/tools/pixel.md)。改动 `components/pixelArt.js` 时可以运行 `node --test tests/pixelArt.test.mjs` 核对分块、透明度和抖色数据。
- 湖面和流星实验通过 `FrameStudio.vue` 截取当前画布的像素。打开调色面板时暂停绘制，关闭时释放这一帧，并按之前的播放状态继续。组件只在打开面板时加载工坊。
- 只在浏览器内读取最大 20 MB 的 JPG、PNG 或 WebP，处理前把长边限制在 1536 像素。PNG 包含完整的像素画，保存前可选整数倍率。图片不会写入站点存储，关页或刷新后需要重新选择。
- 分享使用 `/tools/pixel.html?tone=green&cells=144&dither=1&scene=day`。调色板标识在 `components/tools/PixelTool.vue`，按从深到浅排列色值。长边取 24 到 240 格，`dither=0` 关闭抖色，`scene=night` 选择夜景。分享本地图片的配色时用晴昼示例展示。
- 工具的分享封面是 `public/pixel-studio.png`，来自工坊默认晴昼示例的暮霞配色，长边 144 格，打开抖色，按 8 倍导出。

提交并 push 到 `main` 分支后，GitHub Actions 会运行测试、构建并检查产物，通过后发布。检查脚本只验证本地文件，不请求外站，也不检查页内锚点。

## 首次部署注意事项

本仓库是用户站点（`<用户名>.github.io`），需要到 **Settings → Pages** 把 Source 设置为 **GitHub Actions**，否则 workflow 部署不会生效。

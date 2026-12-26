# 苏禾的博客

程序员苏禾的个人博客，基于 [VuePress 2](https://vuepress.vuejs.press/) + [vuepress-theme-hope](https://theme-hope.vuejs.press/) 构建，纯静态、无数据库，通过 GitHub Actions 部署到 GitHub Pages。

在线地址：<https://blog.xpww.cn/>

## 本地开发

```bash
npm install        # 安装依赖
npm run docs:dev   # 启动本地预览，默认 http://localhost:8080
npm run docs:build # 构建，产物在 docs/.vuepress/dist
```

## 目录结构

```
docs/
├── .vuepress/
│   ├── config.js      # 站点配置（主题、导航、插件）
│   ├── components/    # 页面、文章布局、工具与筛选组件
│   ├── data/updates.js # 项目发布与站点更新记录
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
├── intro.md           # 关于我
└── posts/             # 文章（Markdown）
```

## 维护首页

- 首页和项目页共用 `components/MyProjects.vue` 的项目列表，前三项会在首页展示。官网使用 `link`，GitHub 发布仓库使用 `repo`。截图放在 `public/projects/` 下，`preview` 用于大图，`thumbnail` 用于首页缩略图。
- 首页优先展示最近收藏的四个工具，空位按 `components/ToolBox.vue` 中的顺序补齐。每项的 `key` 对应 `docs/tools/<key>.md`，`aliases` 用来补充搜索关键词。收藏只在当前浏览器的 `VUEPRESS_TOOL_FAVORITES` 中保存工具标识。
- 开发导航的文档清单在 `data/links.js` 中的 `docs` 数组，`shortcuts` 指定首页的六个入口。图标在 `public/links/`，来源与许可见 [Devicon 授权文件](docs/.vuepress/public/links/LICENSE.txt)。全站搜索会同时索引文档说明和动态记录。
- 首页有文章时会显示文章列表的前三篇。个人简介和签名在 `docs/intro.md`，技术栈在 `components/AboutMe.vue`。
- 组件、样式和静态资源路径均相对于 `docs/.vuepress/`。插画制作和项目截图来源见[视觉素材说明](docs/.vuepress/artwork.md)。

## 照片墙

- **站内发布** · 打开[站长入口](https://blog.xpww.cn/photos.html?admin=1)，点击「站长登录」。普通访客打开照片墙时看不到管理入口，知道入口地址也需要验证。
- 首次使用时以 XP-WW 身份[创建细粒度令牌](https://github.com/settings/personal-access-tokens/new?name=Blog+photos&target_name=XP-WW&contents=write&expires_in=30)，选择 **Only select repositories**，只勾选 **XP-WW.github.io**，设置 **Contents → Read and write**，保留 GitHub 自动添加的 Metadata 读取权限。令牌能写入整个仓库，请用密码管理器保管，切勿写入代码、网址或聊天信息。
- 令牌仅用于浏览器直连 GitHub API。验证账号 ID 和仓库权限后即可选择照片、预览、修改标题并确认公开发布。站内导航可复用验证，退出、整页刷新或关闭标签页后需重新输入。若令牌泄露，请在 [GitHub 设置](https://github.com/settings/personal-access-tokens) 中撤销。
- 站内发布每次选择一张不超过 25 MB 的 JPG、PNG 或 WebP，自动去除原片元数据，缩放至最长边不超过 2400 像素，透明区域填白，以 JPG 提交到 `main` 分支的 `photos/标题.jpg`。同名文件不会被覆盖。等待 GitHub Actions 部署完成后刷新页面即可查看。
- 上传时可填写一句话描述，最多 100 字。照片和描述一次提交。登录后点开已发布的照片，可添加、修改描述，清空后保存即可移除。照片墙最多显示两行描述，点击大图查看全文。
- 照片墙只展示站长发布的照片。通过 [GitHub 上传入口](https://github.com/XP-WW/XP-WW.github.io/upload/main/photos) 或在仓库根目录的 [photos/](photos/) 中添加 JPG、PNG 或 WebP 并提交到 main 分支。文件名会显示为标题。
- VuePress 构建时使用 sharp 生成最长边 800 像素的缩略图和 2400 像素的大图，保留图片方向并去除元数据。公开仓库仍会保留原件，上传前请检查隐私信息。本地开发时增删图片后需重启预览。
- 空相册展示日夜插画。发布照片后改为画廊，点击照片查看大图，支持方向键、左右滑动和底部缩略图切换。

## 动态与订阅

- 在 `docs/.vuepress/data/updates.js` 手动维护项目发布和站点更新，时间使用带时区的 ISO 8601 格式。项目发布链接指向对应的 GitHub Release，构建时无需请求 GitHub。
- 构建时自动合并带日期的文章，按时间倒序显示。首页展示最近四条，动态页可按类别筛选，`/rss.xml` 收录最近三十条。文章摘要取自 `description`。
- 设置 `article: false` 或 `draft: true` 会将页面从文章列表、动态和订阅源中排除。页面仍会构建，请勿用这两个字段隐藏私密内容。
- 文章默认使用主题的阅读布局，附带阅读进度条、复制链接和 RSS 入口。自定义了 `layout` 的文章沿用指定布局。

## 如何写文章

在 `docs/posts/` 下新建 `.md` 文件，文件头写 frontmatter：

```yaml
---
title: 文章标题          # 必填
date: 2026-12-25        # 必填，影响排序和时间轴
category: 前端          # 分类，支持数组写多个
tag: [Vue, TypeScript]  # 标签
star: true              # 加入星标文章列表（可选）
sticky: 100             # 置顶（可选，数字越大越靠前）
---

正文第一段……
<!-- more -->          <!-- 摘要分隔符，之前的内容显示在列表页 -->
```

普通页面（如「关于我」）若不想出现在文章列表，加 `article: false`。

提交并 push 到 `main` 分支后，GitHub Actions 会自动构建并发布。

## 首次部署注意事项

本仓库是用户站点（`<用户名>.github.io`），需要到 **Settings → Pages** 把 Source 设置为 **GitHub Actions**，否则 workflow 部署不会生效。

## 许可

博客内容遵循 [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)，代码遵循 MIT。

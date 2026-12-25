# 苏禾的博客

程序员苏禾的个人博客，基于 [VuePress 2](https://vuepress.vuejs.press/) + [vuepress-theme-hope](https://theme-hope.vuejs.press/) 构建，纯静态、无数据库，通过 GitHub Actions 部署到 GitHub Pages。

在线地址：<https://xp-ww.github.io/>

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
│   └── public/        # 静态资源（logo、头像、favicon）
├── README.md          # 博客主页
├── intro.md           # 关于我
└── posts/             # 文章（Markdown）
```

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

---
title: 用 VuePress + GitHub Pages 从零搭建个人博客
date: 2026-12-25
category: 前端
tag:
  - VuePress
  - GitHub Pages
  - 博客搭建
sticky: 100
---

一直想拥有一个完全属于自己的博客：内容用 Markdown 管理、版本控制用 Git、托管零成本、没有数据库和后台。这篇文章记录我用 VuePress 2 + vuepress-theme-hope + GitHub Pages 搭建本站的全过程，希望能帮到有同样想法的人。

<!-- more -->

## 技术选型

静态博客的方案很多，我选择这套组合的理由：

| 需求 | 方案 | 理由 |
| --- | --- | --- |
| 生成器 | VuePress 2 | Vue 3 + Vite，构建快，Markdown 生态成熟 |
| 主题 | vuepress-theme-hope | 原生博客支持：分类、标签、时间轴、 star、摘要、本地搜索 |
| 托管 | GitHub Pages | 免费稳定，推送即部署 |
| 部署 | GitHub Actions | 云端构建，不用手动发布 |

## 初始化项目

```bash
mkdir my-blog && cd my-blog
npm init -y
npm install -D vuepress@next @vuepress/bundler-vite vuepress-theme-hope sass-embedded @vuepress/plugin-slimsearch@next
```

::: tip 版本说明
`vuepress` 的 `latest` 标签仍指向 v1，VuePress 2 需要安装 `vuepress@next`（当前为 `2.0.0-rc.33`）。hope 主题与核心版本需要匹配，安装前可用 `npm view vuepress-theme-hope peerDependencies` 确认。
:::

## 目录结构

```
docs/
├── .vuepress/
│   ├── config.js        # 站点配置
│   └── public/          # 静态资源（favicon、logo、头像等）
├── README.md            # 博客主页（Blog 布局）
├── intro.md             # 关于我
└── posts/               # 文章目录
    └── hello-blog.md
```

## 核心配置

`docs/.vuepress/config.js` 的关键部分：

```js
import { viteBundler } from '@vuepress/bundler-vite'
import { defineUserConfig } from 'vuepress'
import { hopeTheme } from 'vuepress-theme-hope'

export default defineUserConfig({
  base: '/',
  lang: 'zh-CN',
  bundler: viteBundler(),
  theme: hopeTheme({
    hostname: 'https://<你的用户名>.github.io',
    plugins: {
      blog: true,      // 开启文章/分类/标签/时间轴页面
      slimsearch: true // 本地全文搜索
    }
  })
})
```

用户站点（仓库名 `<用户名>.github.io`）的 `base` 固定为 `'/'`。

## 写文章

在 `docs/posts/` 下新建 Markdown 文件，通过 frontmatter 声明文章信息：

```yaml
---
title: 文章标题
date: 2026-12-25
category: 前端          # 或列表形式的多分类
tag: [VuePress, 博客]
star: true              # 进入星标文章列表
sticky: 100             # 置顶，数字越大越靠前
---

正文开头……
<!-- more -->
```

`<!-- more -->` 之前的内容会作为摘要显示在文章列表中。

## GitHub Actions 自动部署

仓库 `<用户名>.github.io` 属于用户站点，Pages 源码不能选择 `gh-pages` 分支，推荐用 Actions 产物部署。`.github/workflows/deploy.yml`：

```yaml
name: 部署博客
on:
  push:
    branches: [main]
permissions:
  contents: read
  pages: write
  id-token: write
jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 22
          cache: npm
      - run: npm ci
      - run: npm run docs:build
      - uses: actions/upload-pages-artifact@v3
        with:
          path: docs/.vuepress/dist
  deploy:
    needs: build
    runs-on: ubuntu-latest
    environment:
      name: github-pages
      url: ${{ steps.deployment.outputs.page_url }}
    steps:
      - id: deployment
        uses: actions/deploy-pages@v4
```

最后在仓库 **Settings → Pages** 中把 Source 设置为 **GitHub Actions**，push 到 `main` 分支即可自动发布。

## 本地开发

```bash
npm run docs:dev    # 本地预览，默认 http://localhost:8080
npm run docs:build  # 产出静态文件到 docs/.vuepress/dist
```

## 总结

整套方案下来，写作流程就是：**新建 Markdown → push → 自动部署**，没有任何后端负担。对程序员来说，博客本身也是一个值得维护的开源项目。

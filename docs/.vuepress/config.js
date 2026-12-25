import { viteBundler } from '@vuepress/bundler-vite'
import { defineUserConfig } from 'vuepress'
import { hopeTheme } from 'vuepress-theme-hope'

export default defineUserConfig({
  base: '/',
  lang: 'zh-CN',
  title: '苏禾的博客',
  description: '程序员苏禾的个人博客，记录全栈开发实践与技术成长。',

  head: [
    ['link', { rel: 'icon', href: '/favicon.svg', type: 'image/svg+xml' }],
  ],

  // vite 8 (rolldown) 下 SSR 构建会错误外部化部分 VuePress 生态包，
  // 导致 Node 直接加载它们时出现 .css / @internal 别名解析失败，
  // 这里显式要求把这些包打进 SSR bundle。
  bundler: viteBundler({
    viteOptions: {
      ssr: {
        noExternal: [
          '@vuepress/theme-helper',
          '@vuepress/plugin-comment',
          '@vuepress/search-helper',
        ],
      },
    },
  }),

  theme: hopeTheme({
    hostname: 'https://xp-ww.github.io',

    author: { name: '苏禾', url: 'https://github.com/XP-WW' },
    favicon: '/favicon.svg',
    logo: '/logo.svg',
    repo: 'https://github.com/XP-WW/XP-WW.github.io',
    docsBranch: 'main',
    docsDir: 'docs',

    navbar: [
      { text: '首页', link: '/' },
      { text: '文章', link: '/article/' },
      { text: '分类', link: '/category/' },
      { text: '标签', link: '/tag/' },
      { text: '时间轴', link: '/timeline/' },
      { text: '项目', link: '/projects.html' },
      { text: '关于我', link: '/intro.html' },
    ],

    // 个人博客不使用文档侧边栏
    sidebar: false,

    // 博客主页博主信息卡片
    blog: {
      name: '苏禾',
      avatar: '/avatar.svg',
      description: '00 后在职全栈程序员，写代码，也写思考。',
      intro: '/intro.html',
      medias: {
        GitHub: 'https://github.com/XP-WW',
      },
      articlePerPage: 10,
    },

    // 文章头部信息（PageView 需要评论/浏览量插件，暂不启用）
    pageInfo: ['Author', 'Original', 'Date', 'ReadingTime', 'Category', 'Tag'],

    editLink: false,

    displayFooter: true,
    footer: 'MIT Licensed | Copyright © 2026 苏禾',
    copyright: false,

    plugins: {
      // 开启博客页面：/article/ /star/ /category/ /tag/ /timeline/
      blog: {
        // 默认规则（有实际文件且非主页）之外，允许用 frontmatter `article: false` 排除普通页面
        filter: (page) =>
          Boolean(page.filePathRelative) &&
          !page.frontmatter.home &&
          page.frontmatter.article !== false,
      },
      // 本地全文搜索
      slimsearch: true,
      // 如需评论，可在此配置 waline / giscus 等，例如：
      // comment: { provider: 'Giscus', repo: 'XP-WW/blog-comments', repoId: '...', category: '...', categoryId: '...' },
    },
  }),
})

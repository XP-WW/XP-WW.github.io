import { viteBundler } from '@vuepress/bundler-vite'
import { defineUserConfig } from 'vuepress'
import { hopeTheme } from 'vuepress-theme-hope'
import { hostname, isArticle, prepareUpdates, writeFeed, feedPreview } from './feed.js'
import { docs as resources } from './data/links.js'
import milestones from './data/updates.js'
import { preparePhotos } from './photos.js'

export default defineUserConfig({
  base: '/',
  lang: 'zh-CN',
  title: '程序员苏禾',
  description: '程序员苏禾的个人博客，记录全栈开发实践与技术成长。',

  async onPrepared(app) {
    await Promise.all([prepareUpdates(app), preparePhotos(app)])
  },
  onPageUpdated: prepareUpdates,
  onGenerated: writeFeed,

  extendsPage(page) {
    if (page.filePathRelative?.startsWith('tools/')) {
      page.frontmatter.layout = 'Showcase'
    } else if (isArticle(page) && !page.frontmatter.layout) {
      page.frontmatter.layout = 'ArticleLayout'
    }
  },

  head: [
    ['link', { rel: 'icon', href: '/logo.png', type: 'image/png' }],
    ['link', { rel: 'alternate', type: 'application/rss+xml', title: '程序员苏禾', href: '/rss.xml' }],
  ],

  // vite 8 (rolldown) 下 SSR 构建会错误外部化部分 VuePress 生态包，
  // 导致 Node 直接加载它们时出现 .css / @internal 别名解析失败，
  // 这里显式要求把这些包打进 SSR bundle。
  bundler: viteBundler({
    viteOptions: {
      plugins: [feedPreview],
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
    hostname,

    author: { name: '苏禾', url: 'https://github.com/XP-WW' },
    favicon: '/logo.png',
    logo: '/logo.png',
    repo: 'https://github.com/XP-WW/XP-WW.github.io',
    docsBranch: 'main',
    docsDir: 'docs',

    navbarLayout: {
      start: ['Brand'],
      center: ['Links'],
      end: ['Search', 'MusicButton', 'Outlook', 'Repo'],
    },
    navbar: [
      { text: '首页', link: '/' },
      { text: '动态', link: '/updates.html' },
      { text: '项目', link: '/projects.html' },
      { text: '工具箱', link: '/tools.html', activeMatch: '^/tools[./]' },
      { text: '开发导航', link: '/links.html' },
      { text: '照片墙', link: '/photos.html' },
      { text: '关于我', link: '/intro.html' },
    ],

    // 个人博客不使用文档侧边栏
    sidebar: false,

    // 博客主页博主信息卡片
    blog: {
      name: '苏禾',
      avatar: '/logo.png',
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
    footer: `<span>© 2026 苏禾</span>
      <nav aria-label="页脚">
        <a href="/rss.xml" target="_blank" rel="noopener">RSS 订阅</a>
        <a href="https://github.com/XP-WW/XP-WW.github.io/issues" target="_blank" rel="noopener noreferrer">留言反馈</a>
        <a href="https://github.com/XP-WW/XP-WW.github.io#许可" target="_blank" rel="noopener noreferrer">内容与代码许可</a>
      </nav>`,
    copyright: false,

    // 预设主题色点显示在右上角「外观」弹层里。
    // 注：rc.112 中只要 $theme-color 是列表预设点就会渲染，此选项实际未被读取；
    // 任意自定义取色由 docs/.vuepress/components/ThemeColorPanel.vue 注入同一弹层。
    themeColor: true,

    plugins: {
      // 开启博客页面：/article/ /star/ /category/ /tag/ /timeline/
      blog: {
        // 默认规则（有实际文件且非主页）之外，允许用 frontmatter `article: false` 排除普通页面
        filter: isArticle,
      },
      // 本地全文搜索
      slimsearch: {
        indexContent: true,
        customFields: [
          { getter: (page) => page.frontmatter.description },
          // Markdown 正文不包含 Vue 组件渲染的文本，单独索引文档和发布记录。
          {
            getter: ({ path }) => {
              if (path === '/links.html') return resources.map(({ name, desc }) => `${name} · ${desc}`)
              if (path === '/updates.html') return milestones.map(({ title, summary }) => `${title} · ${summary}`)
            },
          },
        ],
      },
      // 如需评论，可在此配置 waline / giscus 等，例如：
      // comment: { provider: 'Giscus', repo: 'XP-WW/blog-comments', repoId: '...', category: '...', categoryId: '...' },
    },
  }),
})

import { viteBundler } from '@vuepress/bundler-vite'
import { defineUserConfig } from 'vuepress'
import { hopeTheme } from 'vuepress-theme-hope'
import { hostname, isArticle, prepareUpdates, writeFeed, feedPreview } from './feed.js'
import { docs as resources } from './data/links.js'
import { tools } from './data/tools.js'
import { places } from './data/places.js'
import milestones from './data/updates.js'
import { preparePhotos } from './photos.js'

// 只用公开插画和项目截图做默认分享图，照片墙和足迹页不取相册原片。
const moonlight = ['/lakeside-night.webp', '月光下的像素湖畔与小镇灯火']
const shareImages = {
  '/projects.html': ['/projects/mise-preview.webp', 'MiseDesk 的环境总览和本地工具列表'],
  '/photos.html': ['/album.webp', '湖边的相机与相片，像素风插画'],
  '/footprints.html': ['/album-night.webp', '夜色中的湖畔旅行相册，像素风插画'],
  '/focus.html': moonlight,
  '/year.html': moonlight,
  '/cabin.html': moonlight,
  '/lab.html': ['/pixel-studio.png', '代码绘制的像素湖面与倒影'],
  '/tools/pixel.html': ['/pixel-studio.png', '像素画工坊导出的暮霞湖景'],
}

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
    if (page.path === '/article/') {
      page.frontmatter.layout = 'ArticleShelf'
      page.frontmatter.description = '苏禾的文章目录。新文章也会同步到站点动态和 RSS 订阅源。'
    }
    if (page.path === '/posts/' && !page.filePathRelative) {
      page.title = '文章目录'
      page.data.title = page.routeMeta.title = page.frontmatter.title = page.title
    }
    if (page.filePathRelative?.startsWith('tools/')) {
      page.frontmatter.layout = 'Showcase'
    } else if (isArticle(page) && !page.frontmatter.layout) {
      page.frontmatter.layout = 'ArticleLayout'
    }
    if (page.frontmatter.interactive) page.routeMeta.interactive = true
    if (page.frontmatter.listCover) page.routeMeta.cover = page.frontmatter.listCover
    if (isArticle(page)) page.routeMeta.summary = page.frontmatter.description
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
      plugins: [
        feedPreview,
        {
          name: 'blog-dev-icon',
          apply: 'serve',
          transformIndexHtml: () => [{ tag: 'link', attrs: { rel: 'icon', href: '/logo.png' } }],
        },
      ],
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
      end: ['CommandButton', 'MusicButton', 'Outlook', 'Repo'],
    },
    navbar: [
      { text: '首页', link: '/' },
      { text: '文章', link: '/article/', activeMatch: '^/(article|posts|tag|category|timeline|star)/' },
      { text: '动态', link: '/updates.html' },
      { text: '项目', link: '/projects.html' },
      { text: '工具箱', link: '/tools.html', activeMatch: '^/tools[./]' },
      { text: '开发导航', link: '/links.html' },
      { text: '照片墙', link: '/photos.html' },
      { text: '足迹', link: '/footprints.html' },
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
      // 照片墙与项目页各自提供大图预览。正文中的文章封面保留链接行为。
      photoSwipe: false,
      // 当前主题会在滚动同步 hash 后跳回段首，打断阅读和代码编辑。保留手动目录跳转。
      activeHeaderLinks: false,
      seo: {
        ogp(meta, { path, frontmatter }) {
          const title = path === '/' ? meta['og:site_name'] : meta['og:title']
          const [src, alt] = frontmatter.listCover
            ? [frontmatter.listCover, frontmatter.listCoverAlt || title]
            : shareImages[path] ?? ['/lakeside.webp', '像素湖畔的苏禾和小猫']
          const image = meta['og:image'] || new URL(src, hostname).href
          const imageAlt = meta['og:image'] ? meta['twitter:image:alt'] || title : alt
          return {
            ...meta,
            'og:title': title,
            'og:image': image,
            'og:image:alt': imageAlt,
            'twitter:card': 'summary_large_image',
            'twitter:title': title,
            'twitter:description': meta['og:description'],
            'twitter:image': image,
            'twitter:image:alt': imageAlt,
          }
        },
      },
      // 开启博客页面：/article/ /star/ /category/ /tag/ /timeline/
      blog: {
        // 默认规则（有实际文件且非主页）之外，允许用 frontmatter `article: false` 排除普通页面
        filter: isArticle,
      },
      // 本地全文搜索
      slimsearch: {
        hotKeys: [],
        indexContent: true,
        customFields: [
          { getter: (page) => page.frontmatter.description },
          // 把工具别名索引到各自的详情页，搜索结果可以直接打开工具。
          { getter: ({ path }) => tools.find((tool) => tool.path === path)?.keywords },
          // Markdown 正文不包含 Vue 组件渲染的文本，单独索引文档和发布记录。
          {
            getter: ({ path }) => {
              if (path === '/links.html') return resources.map(({ name, desc }) => `${name} · ${desc}`)
              if (path === '/updates.html') return milestones.map(({ title, summary }) => `${title} · ${summary}`)
              if (path === '/footprints.html') return [
                ...places.map(({ region, fullName }) => `${region} · ${fullName}`),
                ...milestones.filter(item => item.type === '项目发布').map(item => item.title),
              ]
            },
          },
        ],
      },
      // 如需评论，可在此配置 waline / giscus 等，例如：
      // comment: { provider: 'Giscus', repo: 'XP-WW/blog-comments', repoId: '...', category: '...', categoryId: '...' },
    },
  }),
})

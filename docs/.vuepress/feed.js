import { writeFile } from 'node:fs/promises'
import milestones from './data/updates.js'

export const hostname = 'https://blog.xpww.cn'
export const isArticle = ({ filePathRelative, frontmatter }) =>
  Boolean(filePathRelative) && !frontmatter.home && frontmatter.article !== false && !frontmatter.draft

// 动态列表和 RSS 来自同一次构建，未标日期的文章只出现在文章列表。
export function collectUpdates(pages) {
  const articles = pages
    .filter((page) => isArticle(page) && page.date !== '0000-00-00')
    .map(({ date, title, path, frontmatter }) => ({
      type: '文章',
      date: date + 'T00:00:00+08:00',
      title,
      summary: frontmatter.description || '',
      link: path,
    }))
  return [...milestones, ...articles].sort((a, b) => Date.parse(b.date) - Date.parse(a.date))
}

const escapeXml = (value) => String(value).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')

export function renderFeed(updates) {
  const items = updates.slice(0, 30).map((item) => {
    const url = escapeXml(new URL(item.link, hostname).href)
    return `    <item>
      <title>${escapeXml(item.title)}</title>
      <link>${url}</link>
      <guid isPermaLink="false">${url}${item.type === '文章' ? '' : '#' + item.date}</guid>
      <category>${escapeXml(item.type)}</category>
      <pubDate>${new Date(item.date).toUTCString()}</pubDate>
      <description>${escapeXml(item.summary)}</description>
    </item>`
  })
  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>程序员苏禾</title>
    <link>${hostname}/</link>
    <atom:link href="${hostname}/rss.xml" rel="self" type="application/rss+xml"/>
    <description>苏禾的文章、项目发布与站点更新</description>
    <language>zh-CN</language>
${items.join('\n')}
  </channel>
</rss>\n`
}

let rss = ''

export async function prepareUpdates(app) {
  const updates = collectUpdates(app.pages)
  rss = renderFeed(updates)
  await app.writeTemp('updates.js', `export const feedUrl = "${hostname}/rss.xml"
export const updates = ${JSON.stringify(updates)}\n`)
}

export const writeFeed = (app) => writeFile(app.dir.dest('rss.xml'), rss)

// VuePress 开发服务器不会执行 onGenerated。
export const feedPreview = {
  name: 'blog-feed-preview',
  configureServer(server) {
    server.middlewares.use('/rss.xml', (_req, res) => {
      res.setHeader('Content-Type', 'application/rss+xml; charset=utf-8')
      res.end(rss)
    })
  },
}

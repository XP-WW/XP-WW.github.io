import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join, relative, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import { load } from 'cheerio'
import { hostname } from '../docs/.vuepress/feed.js'

const dist = fileURLToPath(new URL('../docs/.vuepress/dist/', import.meta.url))
if (!existsSync(dist)) {
  console.error('未找到构建产物，请先运行 npm run docs:build')
  process.exit(1)
}

// 与发布目录中的真实文件名逐字比较，在 macOS 上也能发现大小写错误。
const files = new Set(readdirSync(dist, { recursive: true, withFileTypes: true })
  .filter(entry => entry.isFile())
  .map(entry => '/' + relative(dist, join(entry.parentPath, entry.name)).split(sep).join('/')))
const read = path => readFileSync(join(dist, path), 'utf8')
const errors = new Set()

function check(source, href) {
  if (!href || href.startsWith('#') || href.startsWith('?')) return
  let path
  try {
    const url = new URL(href, new URL(source, hostname))
    if (url.origin !== hostname) return
    path = decodeURIComponent(url.pathname)
  } catch {
    errors.add(`${source} → 无效地址 ${href}`)
    return
  }
  if (path.endsWith('/')) path += 'index.html'
  if (!files.has(path)) errors.add(`${source} → 缺少文件 ${path}`)
}

const pages = [...files].filter(path => path.endsWith('.html'))
if (!files.has('/index.html')) errors.add('缺少首页 /index.html')
for (const page of pages) {
  const $ = load(read(page))
  for (const attr of ['href', 'src', 'poster']) {
    $(`[${attr}]`).each((_, el) => check(page, $(el).attr(attr)))
  }
  $('[srcset]').each((_, el) => {
    for (const source of $(el).attr('srcset').split(/,\s+/)) check(page, source.trim().split(/\s+/)[0])
  })
  for (const selector of ['meta[property="og:image"]', 'meta[name="twitter:image"]']) {
    const image = $(selector).attr('content')
    if (!image) errors.add(`${page} → 缺少分享图 ${selector}`)
    else check(page, image)
  }
}

for (const path of files) {
  if (!path.endsWith('.css')) continue
  for (const [, url] of read(path).matchAll(/url\(\s*["']?([^"')]+)["']?\s*\)/g)) check(path, url)
}

if (files.has('/rss.xml')) {
  const $ = load(read('/rss.xml'), { xml: true })
  if (!$('rss > channel').length) errors.add('/rss.xml → 缺少 RSS 频道')
  $('channel > item').each((_, item) => {
    const link = $(item).children('link').text().trim()
    if (!link) errors.add(`/rss.xml → 《${$(item).children('title').text()}》缺少链接`)
    else check('/rss.xml', link)
  })
} else errors.add('缺少订阅源 /rss.xml')

if (errors.size) {
  console.error([...errors].join('\n'))
  process.exitCode = 1
} else console.log(`已检查 ${pages.length} 个页面的站内链接、资源、分享图及 RSS 链接。`)

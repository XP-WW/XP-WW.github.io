import { tools } from '../data/tools.js'
import { places } from '../data/places.js'

const pages = [
  ['湖畔实验室', '/lab.html', 'code', '实验 正弦波 波浪 波纹 像素湖面倒影 调色 壁纸 lab'],
  ['旅行地图', '/footprints.html', 'pin', '足迹 城市 明信片 GitHub 热力图 时间线 map'],
  ['年度报告', '/year.html', 'activity', '回顾 总结 年报 year'],
  ['湖畔专注', '/focus.html', 'timer', '番茄钟 计时 focus'],
  ['星光留言墙', '/cabin.html', 'star', '湖畔小屋 星星 留言 星光'],
  ['时光邮局', '/cabin.html?view=mail', 'mail', '写信 时间胶囊 未来 收件箱'],
  ['访客成就', '/cabin.html?view=badges', 'medal', '勋章 手册 彩蛋'],
  ['专注森林', '/focus.html?forest=1', 'tree', '种树 番茄 林地'],
  ['湖畔小猫', '/?cat=1', 'paw', '养猫 摸猫 喂食 宠物'],
  ['工具箱', '/tools.html', 'tools', 'tools'],
  ['文章', '/article/', 'article', '我的收藏 继续阅读 posts'],
  ['首页', '/', 'compass', '主页 小猫 天气 home'],
  ['动态', '/updates.html', 'activity', '站点更新 updates'],
  ['项目', '/projects.html', 'projects', 'projects'],
  ['开发导航', '/links.html', 'compass', '文档 资源 links'],
  ['照片墙', '/photos.html', 'camera', '相册 摄影 图片 photos 时光轴 幻灯片'],
  ['关于我', '/intro.html', 'message', '简介 苏禾 about'],
  ['流星轨迹', '/lab.html?demo=star', 'code', '实验 星星 弹簧动画 弹性 阻尼 spring'],
  ['代码沙箱', '/lab.html?demo=js', 'code', '实验 在线运行 JS JavaScript'],
].map(([title, path, icon, keywords]) => ({ title, path, icon, keywords, group: '页面' }))

const shortcuts = [
  ...pages,
  ...tools.map(({ name, path, desc, keywords }) =>
    ({ title: name, path, detail: desc, keywords, icon: 'tools', group: '工具' })),
  ...places.map(({ name, region, fullName }) => ({
    title: name, detail: region === name ? fullName : region + ' · ' + fullName,
    path: '/footprints.html?place=' + encodeURIComponent(name), icon: 'pin', group: '城市',
  })),
]

// 不用加载正文索引就能打开常用页面、定位城市，以及按标题和标签查找文章。
export function findCommands(query, group, actions, articles) {
  const entries = [
    ...actions,
    ...shortcuts,
    ...articles.map(({ info, path }) => ({
      title: info.title, detail: info.summary, path, icon: 'article', group: '文章',
      keywords: [info.tag, info.category].flat().join(' '),
    })),
  ]
  const text = query.trim().toLowerCase()
  const terms = text.split(/\s+/)
  const candidates = group === '全部' ? entries : entries.filter(item => item.group === group)
  if (!text) return candidates

  const matches = []
  for (const item of candidates) {
    const title = item.title.toLowerCase()
    const keywords = [title, item.keywords, item.detail, item.group].join(' ').toLowerCase()
    if (!terms.every(term => keywords.includes(term))) continue
    // JS 应先命中代码沙箱，随后才是以这两个字母开头的 JSON 工具。
    const exactAlias = item.keywords?.toLowerCase().split(/\s+/).includes(text)
    const rank = title === text ? 0 : exactAlias ? 1 : title.startsWith(text) ? 2 : title.includes(text) ? 3 : 4
    matches.push({ item, rank })
  }
  return matches.sort((a, b) => a.rank - b.rank).map(({ item }) => item)
}

// 全文结果保留小节锚点。与快捷入口相同的路径只显示一次，城市命中时优先保留选区链接。
export function mergeResults(local, results, getPath, group) {
  const items = [...local]
  const seen = new Set(local.map(item => item.path))
  if (local.some(item => item.group === '城市')) seen.add('/footprints.html')
  for (const { title, contents } of results) {
    for (const hit of contents) {
      const path = getPath(hit)
      if (!path.startsWith('/') || seen.has(path)) continue
      const isArticle = path.startsWith('/posts/')
      if (group === '文章' && !isArticle) continue
      seen.add(path)
      const detail = hit.display.map(part => part.text).join(' … ')
      items.push({
        title, path, detail: detail !== title ? detail : '', icon: isArticle ? 'article' : 'search',
        group: isArticle ? '文章' : '全文',
      })
    }
  }
  return items
}

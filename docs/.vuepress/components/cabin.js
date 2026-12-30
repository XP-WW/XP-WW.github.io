// 日历以访客本地时间为准，信件在指定日期的 00:00 开放。
export function localDay(date = new Date(), after = 0) {
  const day = new Date(date.getFullYear(), date.getMonth(), date.getDate() + after, 12)
  return [day.getFullYear(), String(day.getMonth() + 1).padStart(2, '0'), String(day.getDate()).padStart(2, '0')].join('-')
}

export function validDay(day) {
  return typeof day === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(day) &&
    Number.isFinite(Date.parse(day)) && new Date(day).toISOString().slice(0, 10) === day
}

export const letterPrefix = 'SUHE_LETTER:'
export const starPrefix = 'SUHE_STAR:'
export const badgePrefix = 'SUHE_BADGE:'

export function createNote(text, limit) {
  if (typeof text !== 'string' || !text.trim() || text.length > limit) throw new Error('请填写有效内容。')
  return text.trim()
}

export function createLetter(title, text, delivery, today) {
  if (!validDay(delivery) || delivery <= today) throw new Error('请选择明天或之后的日期。')
  return { title: createNote(title, 40), text: createNote(text, 3000), date: today, delivery, read: false }
}

export function loadNotes(storage, prefix) {
  const entries = []
  for (let i = 0; i < storage.length; i++) {
    const key = storage.key(i)
    if (!key?.startsWith(prefix)) continue
    try {
      const entry = JSON.parse(storage.getItem(key))
      if (!validDay(entry?.date)) continue
      if (prefix === letterPrefix) {
        if (!validDay(entry.delivery) || entry.date >= entry.delivery) continue
        createNote(entry.title, 40)
      }
      createNote(entry.text, prefix === letterPrefix ? 3000 : 140)
      entries.push({ ...entry, key })
    } catch (error) {
      if (error.name === 'SecurityError') throw error
      // 单条记录损坏时，其余信件依然可以读。
    }
  }
  return entries.sort((a, b) => b.key.localeCompare(a.key))
}

export const badges = [
  { id: 'hello', title: '初见湖畔', hint: '第一次来到这里', icon: 'sun', path: '/' },
  { id: 'cat', title: '小猫的朋友', hint: '和湖边的小猫互动', icon: 'paw', path: '/?cat=1' },
  { id: 'explore', title: '山河旅人', hint: '在地图上选一座城市', icon: 'pin', path: '/footprints.html' },
  { id: 'lab', title: '动手实验家', hint: '运行公式或代码，或测试流星轨迹', icon: 'code', path: '/lab.html' },
  { id: 'night', title: '夜读者', hint: '在 22 点至次日 5 点阅读动态或文章 10 秒', icon: 'moon', path: '/updates.html' },
  { id: 'focus', title: '第一棵树', hint: '完整完成一轮专注', icon: 'tree', path: '/focus.html' },
  { id: 'letter', title: '时光旅客', hint: '写一封寄往未来的信', icon: 'mail', path: '/cabin.html?view=mail' },
  { id: 'star', title: '点灯人', hint: '在留言墙上点亮一颗本机星', icon: 'star', path: '/cabin.html' },
  { id: 'secret', title: '追星人', hint: '去留言墙上敲三下月亮，接住一颗星', icon: 'spark', path: '/cabin.html' },
]
export const cabinKey = Symbol('cabin')
export function award(id) {
  window.dispatchEvent(new CustomEvent('suhe:achievement', { detail: id }))
}

const repo = 'XP-WW/XP-WW.github.io'
const marker = '【湖畔星光】'
export const starQuery = 'https://api.github.com/search/issues?' + new URLSearchParams({
  q: 'repo:' + repo + ' is:issue is:open in:title "湖畔星光"', sort: 'created', order: 'desc', per_page: '100',
})

export function publicDraft(text) {
  const body = createNote(text, 140)
  return 'https://github.com/' + repo + '/issues/new?' + new URLSearchParams({ title: marker + ' 访客留言', body })
}

export function publicStars(data) {
  if (!Array.isArray(data?.items)) throw new Error('留言数据异常')
  const stars = []
  for (const entry of data.items) {
    if (!entry?.title?.startsWith(marker) || entry.pull_request || entry.state !== 'open' ||
      !Number.isSafeInteger(entry.number) || entry.number < 1 || !entry.user?.login ||
      entry.repository_url !== 'https://api.github.com/repos/' + repo) continue
    const text = typeof entry.body === 'string' ? entry.body.trim() : ''
    if (!text || text.length > 140 || !validDay(entry.created_at?.slice(0, 10))) continue
    stars.push({ key: 'issue-' + entry.number, text, author: entry.user.login, date: entry.created_at.slice(0, 10),
      url: 'https://github.com/' + repo + '/issues/' + entry.number })
  }
  return stars
}

// 只在部署或手动刷新时联网。页面使用随仓库提交的公开统计快照。
import { writeFile } from 'node:fs/promises'

const account = 'XP-WW'
const target = new URL('./data/githubActivity.json', import.meta.url)

async function readCalendar() {
  const { load } = await import('cheerio')
  const response = await fetch(`https://github.com/users/${account}/contributions`, {
    headers: { 'Accept-Language': 'en' },
    signal: AbortSignal.timeout(8000),
  })
  if (!response.ok) throw new Error(`GitHub HTTP ${response.status}`)

  const $ = load(await response.text())
  const total = $('h2').text().trim().match(/^([\d,]+)\s+contributions?\s+in the last year/i)
  const tips = new Map()
  $('tool-tip[for]').each((_, el) => {
    tips.set($(el).attr('for'), $(el).text().trim())
  })
  const cells = $('td[data-date]').toArray().map((el) => {
    const date = $(el).attr('data-date')
    const tip = tips.get($(el).attr('id'))
    const match = tip?.match(/^(No|[\d,]+) contributions? on /)
    if (!match) throw new Error('无法读取每日贡献次数')
    const count = match[1] === 'No' ? 0 : Number(match[1].replaceAll(',', ''))
    return { date, count }
  }).sort((a, b) => a.date.localeCompare(b.date))

  // GitHub 返回从星期日开始的一整年。校验日期连续且总数吻合，避免页面结构变化覆盖快照。
  const start = cells[0]?.date
  const valid = cells.length >= 365 && cells.length <= 373 && cells.every(({ date }, i) =>
    date === new Date(Date.parse(start) + i * 86400000).toISOString().slice(0, 10))
  if (!valid || !total || Number(total[1].replaceAll(',', '')) !== cells.reduce((sum, day) => sum + day.count, 0)) {
    throw new Error('公开贡献日历不完整')
  }
  const days = Object.fromEntries(cells.filter(day => day.count).map(day => [day.date, day.count]))
  return { account, start, end: cells.at(-1).date, days }
}

try {
  const snapshot = await readCalendar()
  await writeFile(target, JSON.stringify(snapshot, null, 2) + '\n')
  console.log(`[GitHub] 已更新 @${account} 的贡献日历至 ${snapshot.end}`)
} catch (error) {
  console.warn(`[GitHub] ${error.message}，沿用仓库中的贡献快照`)
}

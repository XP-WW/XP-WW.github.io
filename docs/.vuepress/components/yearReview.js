// 所有日期按原记录的日历日归组，不随访客时区变化。
function dated(place) {
  const date = place.visitedAt
  return typeof date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(date) &&
    Number.isFinite(Date.parse(date)) && new Date(date).toISOString().slice(0, 10) === date
}

export function reviewYears(activity, updates, places) {
  const dates = [
    activity.end, ...Object.keys(activity.days),
    ...updates.map(item => item.date),
    ...places.filter(dated).map(item => item.visitedAt),
  ]
  return [...new Set(dates.map(date => date.slice(0, 4)))].sort().reverse()
}

export function reviewYear(year, activity, updates, places) {
  const inYear = date => date.startsWith(year + '-')
  const events = updates.filter(item => inYear(item.date))
  const firstVisits = places.filter(place => dated(place) && inYear(place.visitedAt))
    .sort((a, b) => a.visitedAt.localeCompare(b.visitedAt))

  // 贡献快照是滚动区间，未覆盖的月份不能显示为零。
  const start = activity.start > year + '-01-01' ? activity.start : year + '-01-01'
  const end = activity.end < year + '-12-31' ? activity.end : year + '-12-31'
  const months = Array.from({ length: 12 }, (_, i) => {
    const key = year + '-' + String(i + 1).padStart(2, '0')
    const covered = start <= end && key >= start.slice(0, 7) && key <= end.slice(0, 7)
    return { key, number: i + 1, covered, count: 0, active: 0, peak: null }
  })
  let peak = null
  let total = 0
  let active = 0
  for (const [date, count] of Object.entries(activity.days)) {
    if (date < start || date > end || !count) continue
    const month = months[Number(date.slice(5, 7)) - 1]
    month.count += count
    month.active++
    total += count
    active++
    if (!month.peak || count > month.peak.count) month.peak = { date, count }
    if (!peak || count > peak.count) peak = { date, count }
  }
  return {
    year, start, end, covered: start <= end, months, total, active, peak, firstVisits,
    releases: events.filter(item => item.type === '项目发布'),
    articles: events.filter(item => item.type === '文章'),
    changes: events.filter(item => item.type === '站点更新'),
  }
}

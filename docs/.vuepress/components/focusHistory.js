// 一轮一个键，两个标签页同时结束时不会用旧的合计覆盖对方。
export const historyPrefix = 'SUHE_FOCUS_ROUND:'

const pad = n => String(n).padStart(2, '0')
const localDay = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`

function recentDays(now) {
  const today = new Date(now)
  return Array.from({ length: 7 }, (_, i) => {
    // 用本地日历逐日回退，兼容跨月、跨年和夏令时。
    const day = new Date(today.getFullYear(), today.getMonth(), today.getDate() + i - 6)
    return { date: localDay(day), minutes: 0, rounds: 0 }
  })
}

// 旧版记录只有本地日期和分钟数。不要给这些树编造种下的时刻。
function parseRound(text) {
  let entry
  try { entry = JSON.parse(text) } catch { return }
  if (!Number.isInteger(entry?.minutes) || entry.minutes < 1 || entry.minutes > 120 ||
      typeof entry.date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(entry.date)) return
  const day = new Date(entry.date)
  if (!Number.isFinite(day.getTime()) || day.toISOString().slice(0, 10) !== entry.date) return
  const time = typeof entry.time === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(entry.time) ? entry.time : ''
  return { date: entry.date, minutes: entry.minutes, time }
}

export function createFocusHistory() {
  const temporary = new Map()

  function read() {
    const days = recentDays(Date.now())
    const trees = []
    const entries = new Map(temporary)
    let persistent = !temporary.size
    try {
      const { localStorage } = window
      for (const key of Object.keys(localStorage)) {
        if (key.startsWith(historyPrefix)) entries.set(key, localStorage.getItem(key))
      }
    } catch { persistent = false }

    for (const [key, text] of entries) {
      const entry = parseRound(text)
      if (!entry) {
        temporary.delete(key)
        try { window.localStorage.removeItem(key) } catch { persistent = false }
        continue
      }
      // 树和计时记录共用同一个标识，七天窗口只筛选图表，不再删除历史。
      trees.push({ id: key.slice(historyPrefix.length), ...entry })
      const day = days.find(item => item.date === entry.date)
      if (day) {
        day.minutes += entry.minutes
        day.rounds++
      }
    }
    trees.sort((a, b) => a.date.localeCompare(b.date) || a.time.localeCompare(b.time) || a.id.localeCompare(b.id))
    return { days, trees, persistent }
  }

  function record(id, deadline, minutes) {
    const end = new Date(deadline)
    if (!Number.isFinite(end.getTime()) || !Number.isInteger(minutes) || minutes < 1 || minutes > 120) return false
    const date = localDay(end)
    const time = pad(end.getHours()) + ':' + pad(end.getMinutes())
    const key = historyPrefix + id
    if (temporary.has(key)) return false
    const value = JSON.stringify({ date, minutes, time })
    try {
      const { localStorage } = window
      if (localStorage.getItem(key) !== null) return false
      localStorage.setItem(key, value)
    } catch { temporary.set(key, value) }
    return true
  }

  function clear() {
    temporary.clear()
    try {
      const { localStorage } = window
      for (const key of Object.keys(localStorage)) {
        if (key.startsWith(historyPrefix)) localStorage.removeItem(key)
      }
    } catch { /* 仍可清除本页的临时记录 */ }
  }

  return { read, record, clear }
}

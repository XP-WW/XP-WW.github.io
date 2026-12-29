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

export function createFocusHistory() {
  const temporary = new Map()

  function read() {
    const days = recentDays(Date.now())
    const entries = new Map(temporary)
    let persistent = !temporary.size
    try {
      const { localStorage } = window
      for (const key of Object.keys(localStorage)) {
        if (key.startsWith(historyPrefix)) entries.set(key, localStorage.getItem(key))
      }
    } catch { persistent = false }

    for (const [key, text] of entries) {
      let entry
      try { entry = JSON.parse(text) } catch { /* 损坏的单条记录不影响其余数据 */ }
      const day = days.find(item => item.date === entry?.date)
      if (day && Number.isInteger(entry.minutes) && entry.minutes > 0 && entry.minutes <= 120) {
        day.minutes += entry.minutes
        day.rounds++
      } else {
        temporary.delete(key)
        try { window.localStorage.removeItem(key) } catch { persistent = false }
      }
    }
    return { days, persistent }
  }

  function record(id, deadline, minutes) {
    const date = localDay(new Date(deadline))
    // 只在完成一轮或查看记录时整理过期数据，普通页面加载时不遍历存储。
    if (!read().days.some(day => day.date === date)) return
    const key = historyPrefix + id
    const value = JSON.stringify({ date, minutes })
    try {
      const { localStorage } = window
      if (localStorage.getItem(key) === null) localStorage.setItem(key, value)
    } catch { temporary.set(key, value) }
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

import assert from 'node:assert/strict'
import test from 'node:test'
import { reviewYears, reviewYear } from '../docs/.vuepress/components/yearReview.js'

const calendar = {
  start: '2025-12-28', end: '2026-12-28',
  days: { '2025-12-30': 8, '2026-01-01': 1, '2026-02-01': 4, '2026-02-02': 2 },
}
const updates = [
  { date: '2026-01-01T01:00:00+08:00', type: '文章' },
  { date: '2025-12-31T20:00:00+08:00', type: '站点更新' },
  { date: '2026-12-12T10:00:00+08:00', type: '项目发布' },
]

test('报告按原日历年分组，贡献按天累计，记录最活跃日', () => {
  const report = reviewYear('2026', calendar, updates, [])
  assert.equal(report.start, '2026-01-01')
  assert.equal(report.end, calendar.end)
  assert.equal(report.total, 7)
  assert.equal(report.active, 3)
  assert.equal(report.months[1].count, 6)
  assert.deepEqual(report.peak, { date: '2026-02-01', count: 4 })
  assert.equal(report.articles.length, 1)
  assert.equal(report.releases.length, 1)
  assert.equal(report.changes.length, 0)
})

test('缺失的月份、年份与有快照但无活动的月份分开显示', () => {
  const last = reviewYear('2025', calendar, updates, [])
  assert.equal(last.total, 8)
  assert.equal(last.months[10].covered, false)
  assert.equal(last.months[11].covered, true)
  assert.equal(reviewYear('2024', calendar, [], []).covered, false)
  const july = reviewYear('2026', calendar, [], []).months[6]
  assert.equal(july.covered, true)
  assert.equal(july.count, 0)
})

test('只有有效的公开首次到访日期才产生年度旅行记录', () => {
  const places = [{ name: 'A' }, { name: 'B', visitedAt: '2024-02-29' },
    { name: 'C', visitedAt: '2023-02-29' }, { name: 'D', visitedAt: '2026-01-01' }]
  assert.deepEqual(reviewYears(calendar, updates, places), ['2026', '2025', '2024'])
  assert.deepEqual(reviewYear('2026', calendar, updates, places).firstVisits, [places[3]])
  assert.deepEqual(reviewYear('2023', calendar, updates, places).firstVisits, [])
})

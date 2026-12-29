import assert from 'node:assert/strict'
import test from 'node:test'
import { createFocusTimer } from '../docs/.vuepress/components/focusTimer.js'
import { createFocusHistory, historyPrefix } from '../docs/.vuepress/components/focusHistory.js'

class Storage {
  getItem(key) { return this[key] ?? null }
  setItem(key, value) { this[key] = String(value) }
  removeItem(key) { delete this[key] }
}

function setup(t, start = new Date(2026, 11, 31, 23, 58)) {
  t.mock.timers.enable({ apis: ['Date', 'setInterval'], now: +start })
  const globals = { window: new EventTarget(), document: new EventTarget(), sessionStorage: new Storage() }
  for (const [key, value] of Object.entries(globals)) {
    const original = Object.getOwnPropertyDescriptor(globalThis, key)
    Object.defineProperty(globalThis, key, { value, configurable: true })
    t.after(() => {
      if (original) Object.defineProperty(globalThis, key, original)
      else delete globalThis[key]
    })
  }
  window.localStorage = new Storage()
  return window.localStorage
}

test('跨日恢复按截止日期记账，复制会话不重复，休息和提前重置不计入', t => {
  setup(t)
  const timer = createFocusTimer()
  timer.configure([1, 1, 1])
  timer.toggle()
  const clone = { ...sessionStorage }
  timer.unmount()
  t.mock.timers.setTime(Date.now() + 180_000)
  const resumed = createFocusTimer()
  resumed.mount()
  Object.assign(sessionStorage, clone)
  const duplicate = createFocusTimer()
  duplicate.mount()
  duplicate.unmount()
  resumed.reset(1)
  resumed.toggle()
  t.mock.timers.tick(60_000)
  resumed.reset(0)
  resumed.toggle()
  t.mock.timers.tick(15_000)
  resumed.reset()
  resumed.unmount()
  assert.deepEqual(resumed.history.read().days.slice(-2), [
    { date: '2026-12-31', rounds: 1, minutes: 1 },
    { date: '2027-01-01', rounds: 0, minutes: 0 },
  ])
})

test('独立标签页累计时长，剔除过期和损坏项，清空不影响其他存储', t => {
  const storage = setup(t)
  const first = createFocusHistory()
  const second = createFocusHistory()
  storage.setItem('SUHE_LAKE_PAUSED', 'true')
  storage.setItem(historyPrefix + 'broken', '{')
  first.record('a', Date.now(), 25)
  second.record('b', Date.now(), 15)
  t.mock.timers.setTime(+new Date(2027, 0, 6, 9))
  assert.deepEqual(first.read().days[0], { date: '2026-12-31', rounds: 2, minutes: 40 })
  t.mock.timers.setTime(+new Date(2027, 0, 7))
  assert(second.read().days.every(day => !day.minutes && !day.rounds))
  assert.deepEqual(Object.keys(storage), ['SUHE_LAKE_PAUSED'])
  first.record('c', Date.now(), 1)
  second.clear()
  assert.equal(first.read().days.at(-1).rounds, 0)
  assert.equal(storage.getItem('SUHE_LAKE_PAUSED'), 'true')
})

test('禁用本地存储仍能完成跨午夜的专注，手动清除保留当前轮次', t => {
  setup(t)
  Object.defineProperty(window, 'localStorage', { get() { throw new Error('不可用') } })
  const timer = createFocusTimer()
  timer.configure([2, 1, 1])
  timer.toggle()
  t.mock.timers.tick(120_000)
  const { days, persistent } = timer.history.read()
  assert.equal(persistent, false)
  assert.deepEqual(days.at(-1), { date: '2027-01-01', rounds: 1, minutes: 2 })
  timer.history.clear()
  assert.equal(timer.history.read().days.at(-1).minutes, 0)
  assert.equal(timer.rounds, 1)
  timer.unmount()
})

test('后台到点后立即改时长，先按旧时长记账，下一轮使用新时长', t => {
  setup(t)
  const timer = createFocusTimer()
  timer.toggle()
  t.mock.timers.setTime(Date.now() + 26 * 60_000)
  timer.configure([5, 1, 1])
  assert.equal(timer.clock, '05:00')
  assert.deepEqual(timer.history.read().days.at(-1), { date: '2027-01-01', rounds: 1, minutes: 25 })
  timer.unmount()
})

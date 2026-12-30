import assert from 'node:assert/strict'
import test from 'node:test'
import { createFocusTimer } from '../docs/.vuepress/components/focusTimer.js'
import { createFocusHistory, historyPrefix } from '../docs/.vuepress/components/focusHistory.js'
import { groveOf, slots } from '../docs/.vuepress/components/focusForest.js'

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
  const awards = []
  window.addEventListener('suhe:achievement', event => awards.push(event.detail))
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
  assert.deepEqual(awards, ['focus'])
  const { trees } = resumed.history.read()
  assert.equal(trees.length, 1)
  assert.equal(trees[0].time, '23:59')
  assert.equal(trees[0].date, '2026-12-31')
})

test('独立标签页累计时长，七天后保留森林、剔除损坏项，清空不影响其他存储', t => {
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
  assert.deepEqual(second.read().trees.map(tree => tree.id), ['a', 'b'])
  assert.equal(storage.getItem(historyPrefix + 'broken'), null)
  first.record('c', Date.now(), 1)
  second.clear()
  assert.equal(first.read().days.at(-1).rounds, 0)
  assert.deepEqual(first.read().trees, [])
  assert.deepEqual(Object.keys(storage), ['SUHE_LAKE_PAUSED'])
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
  assert.equal(timer.history.read().trees.length, 1)
  timer.history.clear()
  assert.equal(timer.history.read().trees.length, 0)
  assert.equal(timer.history.read().days.at(-1).minutes, 0)
  assert.equal(timer.rounds, 1)
  timer.unmount()
})

test('旧记录按日期进入森林，不虚构具体时间，同一轮只种一次', t => {
  const storage = setup(t)
  storage.setItem(historyPrefix + 'old', JSON.stringify({ date: '2024-02-29', minutes: 25 }))
  storage.setItem(historyPrefix + 'invalid', JSON.stringify({ date: '2025-02-29', minutes: 30 }))
  const history = createFocusHistory()
  assert.equal(history.record('old', Date.now(), 20), false)
  assert.equal(history.record('b', Date.now(), 15), true)
  assert.equal(history.record('a', Date.now() + 60_000, 25), true)
  assert.equal(history.record('bad', NaN, 1), false)
  assert.equal(history.record('bad', Date.now(), 0), false)
  const { trees } = history.read()
  assert.deepEqual(trees.map(tree => tree.id), ['old', 'b', 'a'])
  assert.deepEqual(trees[0], { id: 'old', date: '2024-02-29', minutes: 25, time: '' })
  assert.equal(trees[2].time, '23:59')
})

test('按专注顺序种植，跨林地生长，原位置保持稳定', () => {
  assert.deepEqual(groveOf([], 1), [])
  const trees = Array.from({ length: slots.length + 1 }, (_, id) => ({ id }))
  const first = groveOf(trees.slice(0, 1), 1)[0]
  assert.equal(first.stage, 0)
  assert.equal(first.untilNext, 1)
  const grove = groveOf(trees, 1)
  assert.equal(grove.length, slots.length)
  assert.equal(grove[0].stage, 2)
  assert.equal(grove[0].x, first.x)
  assert.equal(grove[0].y, first.y)
  assert.equal(grove[0].kind, first.kind)
  assert.deepEqual(grove.slice(-3).map(tree => tree.stage), [2, 1, 1])
  assert.deepEqual(grove.slice(-3).map(tree => tree.untilNext), [0, 1, 2])
  const latest = groveOf(trees, 2)
  assert.equal(latest.length, 1)
  assert.equal(latest[0].number, slots.length + 1)
  assert.equal(latest[0].stage, 0)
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

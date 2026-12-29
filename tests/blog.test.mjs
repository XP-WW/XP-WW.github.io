import assert from 'node:assert/strict'
import test from 'node:test'
import { createFocusTimer } from '../docs/.vuepress/components/focusTimer.js'
import { maxLength, parseWave } from '../docs/.vuepress/components/waveFormula.js'

function timerSession(t) {
  t.mock.timers.enable({ apis: ['Date', 'setInterval'], now: 1_000_000 })
  const saved = new Map()
  const browser = {
    document: new EventTarget(),
    window: new EventTarget(),
    sessionStorage: { getItem: key => saved.get(key) ?? null, setItem: (key, value) => saved.set(key, value) },
  }
  const originals = new Map()
  for (const [key, value] of Object.entries(browser)) {
    originals.set(key, Object.getOwnPropertyDescriptor(globalThis, key))
    Object.defineProperty(globalThis, key, { value, configurable: true })
  }

  const player = { play: t.mock.fn(), pause: t.mock.fn() }
  let timer
  function reload() {
    timer?.unmount()
    timer = createFocusTimer()
    timer.player = player
    timer.mount()
    return timer
  }
  t.after(() => {
    timer.unmount()
    for (const [key, original] of originals) {
      if (original) Object.defineProperty(globalThis, key, original)
      else delete globalThis[key]
    }
  })
  return { timer: reload(), player, reload }
}

test('刷新按截止时间恢复，暂停后再刷新保留剩余时间，音乐不自动播放', t => {
  const { timer, player, reload } = timerSession(t)
  timer.linkMusic(true)
  timer.toggle()
  t.mock.timers.tick(12_500)
  const restored = reload()
  assert.equal(restored.clock, '24:48')
  assert.equal(restored.running, true)
  assert.equal(restored.linked, true)
  assert.equal(player.play.mock.callCount(), 1)
  restored.toggle()
  assert.equal(player.pause.mock.callCount(), 1)
  t.mock.timers.tick(10_000)
  const paused = reload()
  assert.equal(paused.running, false)
  assert.equal(paused.left, 25 * 60_000 - 12_500)
})

test('时长只接受 3 个 1 至 120 的整数，仅修改当前阶段时重置计时', t => {
  const { timer } = timerSession(t)
  timer.toggle()
  t.mock.timers.tick(1000)
  for (const values of [[1, 2], [0, 5, 15], [25, 121, 15], [25, 5, 1.5]]) {
    timer.configure(values)
    assert.deepEqual(timer.minutes, [25, 5, 15])
  }
  timer.configure([25, 1, 120])
  assert.equal(timer.running, true)
  assert.equal(timer.clock, '24:59')
  timer.configure([1, 1, 120])
  assert.equal(timer.running, false)
  assert.equal(timer.clock, '01:00')
  timer.reset(2)
  assert.equal(timer.clock, '120:00')
})

test('后台跨过截止时间只计一次专注并暂停联动音乐，休息结束不计轮次', t => {
  const { timer, reload, player } = timerSession(t)
  timer.configure([1, 1, 1])
  timer.toggle()
  assert.equal(player.play.mock.callCount(), 0)
  timer.linkMusic(true)
  assert.equal(player.play.mock.callCount(), 1)
  t.mock.timers.setTime(Date.now() + 90_000)
  document.dispatchEvent(new Event('visibilitychange'))
  window.dispatchEvent(new Event('pageshow'))
  assert.equal(timer.running, false)
  assert.equal(timer.clock, '00:00')
  assert.equal(timer.rounds, 1)
  assert.equal(player.pause.mock.callCount(), 1)
  const restored = reload()
  restored.reset(1)
  restored.toggle()
  t.mock.timers.tick(60_000)
  assert.equal(restored.running, false)
  assert.equal(restored.rounds, 1)
})

test('叠浪公式支持换行、三角函数、负数和四则运算优先级', () => {
  const wave = parseWave('5 * Math.sin(y * .4 - t * 3)\n+ 2 * Math.cos(y * 1.8 + t * 4)')
  for (const [y, t] of [[0, 0], [2, 1.5], [8, 3]]) {
    assert.equal(wave(y, t), 5 * Math.sin(y * .4 - t * 3) + 2 * Math.cos(y * 1.8 + t * 4))
  }
  assert.equal(parseWave('-(y + t) / 2 * 3 - 1 - 2')(6, 2), -15)
})

test('非法公式提示出错位置，超长输入与运行时除零分别报错', () => {
  for (const source of ['', 'Math.sin(y', 'Math.sqrt(t)', 't +', 'y t', 'y; t']) {
    assert.throws(() => parseWave(source), /第 \d+ 个字符处/, source)
  }
  assert.throws(() => parseWave('1'.repeat(maxLength + 1)), /公式最长/)
  const wave = parseWave('1 / (y - t)')
  assert.equal(wave(2, 1), 1)
  assert.throws(() => wave(1, 1), /有限数/)
})

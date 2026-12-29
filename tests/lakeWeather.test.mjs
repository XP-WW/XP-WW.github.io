import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createWeather } from '../docs/.vuepress/components/lakeWeather.js'
import { weatherOptions } from '../docs/.vuepress/components/useLakeScenery.js'

function render(mode, time, width = 400, height = 160) {
  const pixels = []
  const bolts = []
  const ctx = {
    canvas: { width, height },
    clearRect() {}, save() {}, restore() {}, translate() {}, scale() {},
    beginPath() {}, moveTo() {}, lineTo() {},
    stroke() { bolts.push(this.globalAlpha) },
    fillRect(...args) { pixels.push([...args, this.fillStyle, this.globalAlpha]) },
  }
  createWeather(ctx, mode)(time)
  return { pixels, bolts }
}

test('五种湖景天气在同一播放时间重绘一致，随时间变化且限制全屏绘制量', () => {
  const effects = weatherOptions.filter(option => option.id !== 'clear')
  assert.equal(effects.length, 5)
  for (const { id } of effects) {
    const now = render(id, 0)
    assert.ok(now.pixels.length > 0)
    assert.deepEqual(render(id, 0), now)
    assert.notDeepEqual(render(id, 0.25), now)
    const large = render(id, 43200, 800, 450)
    assert.ok(large.pixels.length <= 1200)
    for (const [x, y, w, h, , opacity] of large.pixels) {
      assert.ok([x, y, w, h].every(Number.isInteger))
      assert.ok(opacity >= 0 && opacity <= 1)
    }
  }
})

test('闪电只在局部间歇出现，普通降雨没有电弧', () => {
  assert.equal(render('rain', 0).bolts.length, 0)
  assert.ok(render('storm', 0).bolts.length > 0)
  for (let time = 2; time < 7; time++) assert.equal(render('storm', time).bolts.length, 0)
  assert.ok(render('storm', 8).bolts.length > 0)
})

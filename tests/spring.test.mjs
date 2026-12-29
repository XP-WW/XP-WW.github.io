import assert from 'node:assert/strict'
import test from 'node:test'
import { dt, move, response, readParameters } from '../docs/.vuepress/components/spring.js'

test('分享链接仅恢复两个有效的滑块值', () => {
  assert.deepEqual(readParameters('25', '4'), { k: 25, c: 4 })
  assert.deepEqual(readParameters('225', '40'), { k: 225, c: 40 })
  for (const pair of [['226', '5'], ['101', '11'], ['100', '-2'], ['25', '41'], ['100', '1e1'],
    [['100', '10'], '8'], ['100', null], [undefined, undefined]]) {
    assert.equal(readParameters(...pair), undefined)
  }
})

test('弹簧步进能复现各阻尼系数下的位置与峰值', () => {
  for (const [c, at04, peak] of [[8, '120.2', '124.7'], [20, '90.7', '100.0'], [36, '67.7', '99.7']]) {
    const samples = response(100, c)
    assert.equal(samples.length, 2 / dt + 1)
    assert.equal(samples[48].toFixed(1), at04)
    assert.equal(Math.max(...samples).toFixed(1), peak)
  }
})

test('可选参数下弹簧均能收敛到静止目标，不因移动方向改变响应', () => {
  for (const k of [25, 100, 225]) {
    for (const c of [4, 8, 20, 40]) {
      const p = { x: 0, v: 0 }
      const q = { x: 0, v: 0 }
      for (let step = 0; step < 20 / dt; step++) {
        move(p, 100, k, c)
        move(q, -100, k, c)
        assert.equal(p.x, -q.x)
      }
      assert(Math.abs(p.x - 100) < .001)
    }
  }
})

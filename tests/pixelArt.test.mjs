import assert from 'node:assert/strict'
import test from 'node:test'
import { gridSize, sampleBlocks, mapColors } from '../docs/.vuepress/components/pixelArt.js'

test('网格适配横图、竖图、极窄图和小于网格的源图', () => {
  assert.deepEqual(gridSize(1280, 720, 144), { width: 144, height: 81 })
  assert.deepEqual(gridSize(720, 1280, 144), { width: 81, height: 144 })
  assert.deepEqual(gridSize(1, 1200, 24), { width: 1, height: 24 })
  assert.deepEqual(gridSize(2, 1, 48), { width: 2, height: 1 })
})

test('分块覆盖到图像的最后一列和最后一行', () => {
  const data = Array.from({ length: 15 }, (_, i) => [i, i * 10, 0, 255]).flat()
  const out = sampleBlocks({ width: 5, height: 3, data }, 2)
  assert.deepEqual([...out.data], [6, 55, 0, 255, 8, 80, 0, 255])
})

test('透明像素不改变邻居的色相。保留平均不透明度', () => {
  const input = { width: 2, height: 1, data: [255, 0, 0, 255, 0, 0, 255, 0] }
  assert.deepEqual([...sampleBlocks(input, 1).data], [255, 0, 0, 128])
  assert.deepEqual([...sampleBlocks(input, 2).data], [255, 0, 0, 255, 0, 0, 0, 0])
})

test('抖色用两种颜色交错表示灰色，不改动透明度和原色缓存', () => {
  const data = new Uint8ClampedArray(Array(16).fill([128, 128, 128, 127]).flat())
  const grid = { width: 4, data }
  const colors = [[0, 0, 0], [255, 255, 255]]
  assert.equal(mapColors(grid, colors, false).filter(v => v === 255).length, 48)
  const mixed = mapColors(grid, colors, true)
  assert.equal(mixed.filter(v => v === 255).length, 24)
  assert.equal(mixed.filter(v => v === 127).length, 16)
  assert.equal(mapColors(grid, [], true).filter(v => v === 128).length, 48)
})

test('四级调色板在 4 × 4 网格中复现 8 格和 12 格浅绿', () => {
  const palette = [0, 1, 2, 3].map(n => [n, n, n])
  for (const [gray, count] of [[128, 8], [150, 12]]) {
    const grid = { width: 4, data: new Uint8ClampedArray(Array(16).fill([gray, gray, gray, 255]).flat()) }
    assert.equal(mapColors(grid, palette, true).filter(v => v === 2).length, count * 3)
    assert.equal(mapColors(grid, palette, false).filter(v => v === 2).length, 16 * 3)
  }
})

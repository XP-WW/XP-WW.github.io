import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { places } from '../docs/.vuepress/data/places.js'
import {
  boundedView, distanceKm, distanceScale, earthKm, fitAreas, limits, visibleLabels, zoomAt,
} from '../docs/.vuepress/components/placeMap.js'

const atlas = JSON.parse(readFileSync(new URL('../docs/.vuepress/public/maps/regions.json', import.meta.url), 'utf8'))
const areas = Object.values(atlas.districts)

// 逐环解码 build-atlas.py 的 M x y l dx dy … Z，按 SVG 的 evenodd 规则计数交点。
function contains(d, [px, py]) {
  let inside = false
  for (const ring of d.split('Z').slice(0, -1)) {
    const [start, deltas] = ring.slice(1).split('l')
    const [x0, y0] = start.split(' ').map(Number)
    const steps = deltas.split(' ').map(Number)
    assert.ok(steps.length >= 4 && steps.length % 2 === 0)
    let x = x0, y = y0
    for (let i = 0; i <= steps.length; i += 2) {
      const nx = i === steps.length ? x0 : x + steps[i]
      const ny = i === steps.length ? y0 : y + steps[i + 1]
      if ((y > py) !== (ny > py) && px < x + (py - y) * (nx - x) / (ny - y)) inside = !inside
      x = nx
      y = ny
    }
  }
  return inside
}

function project({ lon, lat }) {
  const [west, north, units] = atlas.projection.match(/\d+(?:\.\d+)?/g).map(Number)
  const rad = Math.PI / 180
  const mercator = deg => Math.asinh(Math.tan(deg * rad)) / rad
  return [(lon - west) * units, (mercator(north) - mercator(lat)) * units]
}

test('大圆距离按公里计算，跨越日界线时取短弧', () => {
  const a = { lat: 0, lon: -179 }
  const b = { lat: 0, lon: 179 }
  assert.equal(distanceKm(a, a), 0)
  assert.equal(distanceKm(a, b), distanceKm(b, a))
  assert.ok(Math.abs(distanceKm(a, b) - Math.PI * earthKm / 90) < 1e-8)
  assert.ok(Math.abs(distanceKm(a, { lat: 0, lon: 1 }) - Math.PI * earthKm) < 1e-8)
})

test('公开地点与地图上的行政区按名称一一对应', () => {
  assert.deepEqual(Object.keys(atlas.districts).sort(), places.map(p => p.name).sort())
  assert.equal(new Set(areas.map(area => area.osm)).size, places.length)
  const chengdu = places.find(p => p.name === '成都')
  const sanya = places.find(p => p.name === '三亚')
  assert.equal(Math.round(distanceKm(chengdu, sanya)), 1486)
})

test('简化和量化后的行政区同时包含地名锚点与市区或州府代表点', () => {
  for (const place of places) {
    const { d, anchor } = atlas.districts[place.name]
    assert.match(d, /^M.*Z$/)
    assert.ok(contains(d, anchor), place.name + '的地名锚点越界')
    assert.ok(contains(d, project(place)), place.name + '的代表点越界')
  }
})

test('总览适配横竖屏，逐区聚焦后始终保留所选地名', () => {
  for (const [width, height] of [[320, 440], [920, 590], [390, 844], [1920, 640], [320, 1024], [2560, 540]]) {
    const screen = { width, height }
    const fit = fitAreas(areas, screen)
    const range = limits(fit)
    const overview = boundedView(fit, screen, atlas.size, range)
    for (const [name, area] of Object.entries(atlas.districts)) {
      const [l, t, r, b] = area.bounds
      const target = `${width} × ${height} · ${name}`
      assert.ok(Math.max(overview.x - l, r - overview.x) * overview.k <= width / 2, target)
      assert.ok(Math.max(overview.y - t, b - overview.y) * overview.k <= height / 2, target)
      const view = boundedView(fitAreas([area], screen), screen, atlas.size, range)
      const labels = visibleLabels(atlas, name, view, screen, view.k / range.min)
      assert.deepEqual(labels.filter(label => label.active).map(label => label.name), [name], target)
    }
  }
})

test('比例尺对应视图中心纬度的实际距离，误差在一个像素内', () => {
  for (const place of places) {
    const [x, y] = project(place)
    const [east] = project({ ...place, lon: place.lon + 1 })
    const kmPerDegree = distanceKm(place, { ...place, lon: place.lon + 1 })
    for (const k of [.02, .2]) {
      const { width, km } = distanceScale({ y, k })
      assert.ok(Math.abs(km / kmPerDegree * (east - x) * k - width) < 1, place.name)
    }
  }
})

test('连续缩放保持指针下的地理位置不动', () => {
  const start = fitAreas(areas, { width: 640, height: 480 })
  const dx = -94, dy = 80
  const zoom = zoomAt(start, start.k * 3, dx, dy)
  assert.ok(Math.abs(zoom.x + dx / zoom.k - (start.x + dx / start.k)) < 1e-8)
  assert.ok(Math.abs(zoom.y + dy / zoom.k - (start.y + dy / start.k)) < 1e-8)
  const back = zoomAt(zoom, start.k, dx, dy)
  assert.ok(Math.hypot(back.x - start.x, back.y - start.y) < 1e-8)
})

test('总览中的地名标签不遮挡相邻市州的点击位置', () => {
  for (const screen of [{ width: 356, height: 456 }, { width: 906, height: 627 }]) {
    const view = fitAreas(areas, screen)
    for (const selected of places) {
      const labels = visibleLabels(atlas, selected.name, view, screen, 1)
      assert.ok(labels.some(label => label.active), selected.name)
      for (const label of labels.filter(label => label.visited)) {
        for (const [name, { anchor: [x, y] }] of Object.entries(atlas.districts)) {
          if (name === label.name) continue
          const dx = screen.width / 2 + (x - view.x) * view.k - label.cx
          const dy = screen.height / 2 + (y - view.y) * view.k - label.cy
          assert.ok(Math.abs(dx) > label.w || Math.abs(dy) > (label.active ? 15 : label.font / 2),
            label.name + '遮挡了' + name)
        }
      }
    }
  }
})

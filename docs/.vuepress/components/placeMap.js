export const earthKm = 6371
const rad = Math.PI / 180

// 两个公开代表点之间沿球面的最短距离，不推算实际交通里程。
export function distanceKm(a, b) {
  const lat = Math.sin((b.lat - a.lat) * rad / 2)
  const lon = Math.sin((b.lon - a.lon) * rad / 2)
  const h = lat ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * lon ** 2
  return 2 * earthKm * Math.asin(Math.sqrt(Math.min(1, h)))
}

// 本地矢量与地形使用同一墨卡托坐标系。经度 1° 对应 1000 个地图单位。
const north = Math.asinh(Math.tan(50 * rad))
export const clamp = (n, min, max) => Math.max(min, Math.min(max, n))

export function fitAreas(areas, screen) {
  const left = Math.min(...areas.map(area => area.bounds[0]))
  const right = Math.max(...areas.map(area => area.bounds[2]))
  const top = Math.min(...areas.map(area => area.bounds[1]))
  const bottom = Math.max(...areas.map(area => area.bounds[3]))
  const k = Math.min(
    (screen.width - 70) / Math.max(2300, right - left),
    (screen.height - 96) / Math.max(2300, bottom - top),
  )
  return { x: (left + right) / 2, y: (top + bottom) / 2, k }
}

export function limits(overview) {
  return { min: overview.k, max: Math.max(overview.k * 10, .24) }
}

export function boundedView(view, screen, size, range) {
  const k = clamp(view.k, range.min, range.max)
  const dx = screen.width / (2 * k), dy = screen.height / (2 * k)
  // 极端长宽比下优先保留完整足迹，避免为了填满屏幕而裁掉两端的城市。
  return {
    k,
    x: dx * 2 >= size[0] ? size[0] / 2 : clamp(view.x, dx, size[0] - dx),
    y: dy * 2 >= size[1] ? size[1] / 2 : clamp(view.y, dy, size[1] - dy),
  }
}

// 缩放时保持鼠标或双指中心下的地图坐标不变。dx、dy 相对视窗中心。
export function zoomAt(view, k, dx, dy) {
  const delta = 1 / view.k - 1 / k
  return { k, x: view.x + dx * delta, y: view.y + dy * delta }
}

export function distanceScale({ y, k }) {
  const kmPerPx = (earthKm * rad / 1000) / (Math.cosh(north - y * rad / 1000) * k)
  const max = kmPerPx * 98
  const factor = 10 ** Math.floor(Math.log10(max))
  const km = [5, 2, 1].find(n => n * factor <= max) * factor
  return { km, width: Math.round(km / kmPerPx) }
}

// 标签只在屏幕坐标中布局，字号随视口变化，不跟着地形放大。
export function visibleLabels(atlas, current, view, screen, zoom) {
  const results = []
  const used = [
    [0, 0, 132, 63], [screen.width - 63, 0, screen.width, 63],
    [screen.width - 63, screen.height - 174, screen.width, screen.height],
    [0, screen.height - 52, 118, screen.height],
  ]
  const mobile = screen.width < 520
  const areas = Object.entries(atlas.districts)
  const project = (x, y) => [
    screen.width / 2 + (x - view.x) * view.k,
    screen.height / 2 + (y - view.y) * view.k,
  ]
  const points = areas.map(([name, district]) => [name, ...project(...district.anchor)])

  function add(name, px, py, visited, small = false) {
    const active = name === current
    const [x, y] = project(px, py)
    if (x < 0 || y < 0 || x > screen.width || y > screen.height) return
    const font = (mobile ? 12 : 14) + (active ? 1 : visited ? 0 : -1)
    const w = (font * name.length + (active ? 24 : 8)) / 2
    const h = active ? 18 : font / 2 + 4
    // 标签避开其他市州的可点击中心。密集地区的选中标签可沿引线移到外侧。
    const offsets = active
      ? [[0, -26], [0, 26], [-w - 14, 0], [w + 14, 0], [0, -55], [-w - 16, -42],
        [w + 16, -42], [-w - 16, 42], [w + 16, 42], [0, 55], [0, -80], [0, 80]]
      : small ? [[0, 15], [0, -15]] : [[0, 0]]
    for (const [dx, dy] of offsets) {
      const cx = x + dx, cy = y + dy
      if (cx < w || cx + w > screen.width || cy < h || cy + h > screen.height) continue
      if (used.some(([l, t, r, b]) => cx + w > l && cx - w < r && cy + h > t && cy - h < b)) continue
      if (points.some(([other, ax, ay]) => other !== name && Math.abs(cx - ax) < w + 2 && Math.abs(cy - ay) < h + 2)) continue
      results.push({ name, cx, cy, dx, dy, font, w, active, visited, small })
      used.push([cx - w, cy - h, cx + w, cy + h])
      if (active || small) used.push([x - 6, y - 6, x + 6, y + 6])
      return
    }
  }
  const area = ([, { bounds: [l, t, r, b] }]) => (r - l) * (b - t)
  areas.sort((a, b) => Number(b[0] === current) - Number(a[0] === current) || area(b) - area(a))
  for (const [name, district] of areas) {
    const [l, t, r, b] = district.bounds
    add(name, ...district.anchor, true, Math.min(r - l, b - t) * view.k < 19)
  }
  for (const [name, x, y, rank] of atlas.labels) {
    if (rank <= (zoom < 1.6 ? 3 : zoom < 2.4 ? 4 : 6)) add(name, x, y, false)
  }
  return results
}

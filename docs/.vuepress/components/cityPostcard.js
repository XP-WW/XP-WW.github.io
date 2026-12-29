// 只在打开明信片时绘制。沿用地图中已载入的行政区路径，本地绘制，不拼接外部图片。
const palettes = {
  night: ['#071d3b', '#16587a', '#69cacc', '#0d4761', '#082d4c', '#051f34', '#8affdf', '#02b0c4'],
  dusk: ['#2b2046', '#9c5364', '#ffbc75', '#813f57', '#4f3150', '#2b203d', '#fff0b2', '#ff914d'],
}

export function drawPostcard(canvas, place, district, theme, message) {
  const ctx = canvas.getContext('2d')
  const [top, middle, horizon, far, mid, near, light, shadow] = palettes[theme]
  const font = 'system-ui, "PingFang SC", sans-serif'
  const ink = '#153244'
  const paper = '#fff9ed'
  const circle = (x, y, r, color) => {
    ctx.fillStyle = color
    ctx.beginPath()
    ctx.arc(x, y, r, 0, 2 * Math.PI)
    ctx.fill()
  }
  const text = (str, x, y, size, color, weight = 500, maxWidth = 1240) => {
    ctx.font = weight + ' ' + size + 'px ' + font
    ctx.fillStyle = color
    ctx.fillText(str, x, y, maxWidth)
  }

  ctx.fillStyle = paper
  ctx.fillRect(0, 0, 1440, 960)
  const sky = ctx.createLinearGradient(0, 36, 0, 662)
  sky.addColorStop(0, top)
  sky.addColorStop(.59, middle)
  sky.addColorStop(1, horizon)
  ctx.fillStyle = sky
  ctx.fillRect(36, 36, 1368, 640)

  // 经纬度决定星点与山形的变化，同一城市在不同设备上使用同样的构图。
  const seed = place.lat + place.lon
  for (let i = 0; i < 175; i++) {
    const x = 60 + Math.abs(Math.sin(seed * i + 1) * 53218) % 1320
    const y = 60 + Math.abs(Math.sin(seed * i + 2) * 67335) % 386
    circle(x, y, i % 9 === 1 ? 2.7 : 1.5, i % 3 ? '#ffffff66' : '#ffffffbc')
  }
  for (const [layer, color] of [far, mid, near].entries()) {
    ctx.fillStyle = color
    for (let x = 0; x < 1368; x += 8) {
      const t = (x + seed * layer * 6) * .008
      const height = 148 - 50 * layer + 25 * Math.sin(t + seed) + 20 * Math.sin(t * 2)
        + 9 * Math.sin(t * 5) + 4 * Math.sin(t * 12)
      ctx.fillRect(36 + x, 676, 8, -Math.max(8, Math.round(height / 8) * 8))
    }
  }

  if (district) {
    const [left, upper, right, bottom] = district.bounds
    const scale = Math.min(506 / (right - left), 466 / (bottom - upper))
    const path = new Path2D(district.d)
    ctx.save()
    ctx.translate(1028, 345)
    ctx.scale(scale, scale)
    ctx.translate(-(left + right) / 2, -(upper + bottom) / 2)
    const gradient = ctx.createLinearGradient(left, upper, right, bottom)
    gradient.addColorStop(0, light)
    gradient.addColorStop(1, shadow)
    ctx.fillStyle = gradient
    ctx.strokeStyle = paper
    ctx.lineWidth = 3 / scale
    ctx.lineJoin = 'round'
    ctx.shadowColor = '#000b2644'
    ctx.shadowBlur = 44
    ctx.fill(path, 'evenodd')
    ctx.shadowBlur = 0
    ctx.stroke(path)
    const [x, y] = district.anchor
    circle(x, y, 35 / scale, '#ffffff55')
    circle(x, y, 19 / scale, paper)
    circle(x, y, 10 / scale, ink)
    ctx.restore()
  } else {
    // 地图未加载或断网时仍可导出纯风景卡。
    for (const r of [185, 155, 120]) circle(1028, 326, r, r === 120 ? paper : '#ffffff1f')
  }

  text('苏禾的旅行足迹', 112, 154, 34, light, 650)
  text(place.name, 102, 350, 154, paper, 800, 584)
  const region = place.region === place.name ? place.fullName : place.region + ' · ' + place.fullName
  text(region, 112, 431, 38, '#fff')
  text(Math.abs(place.lat).toFixed(2) + '°' + (place.lat < 0 ? 'S' : 'N') + '    ' +
    Math.abs(place.lon).toFixed(2) + '°' + (place.lon < 0 ? 'W' : 'E'), 112, 610, 30, paper)
  text('blog.xpww.cn', 1107, 634, 28, paper)

  text(message.trim() || '寄自' + place.name + '的城市明信片', 84, 799, 52, ink, 650)
  ctx.fillStyle = '#d4cfc1'
  ctx.fillRect(84, 849, 1272, 2)
  text('代表点  GeoNames · CC BY 4.0', 84, 908, 22, '#426071')
  if (district) {
    ctx.textAlign = 'right'
    text('© OpenStreetMap contributors · ODbL 1.0 · openstreetmap.org/copyright', 1356, 908, 22, '#426071')
  }
}

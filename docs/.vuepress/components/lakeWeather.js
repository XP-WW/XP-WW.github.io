// 每个粒子固定起点和深度，位置由播放时间决定。暂停、重绘或调整窗口大小时不会重新随机。
function particles(count) {
  let seed = 1523
  const random = () => (seed = seed * 16807 % 2147483647) / 2147483647
  return Array.from({ length: count }, () => ({ x: random(), y: random(), depth: random() }))
}

function lightning(ctx, w, h, time) {
  // 每八秒只绘制一条缓慢明灭的局部电弧，不使用整屏闪光。
  const phase = (time + .65) % 8
  if (phase > 1.7) return
  const x = w * (.55 + Math.cos(Math.floor((time + .65) / 8) * 2.7) * .14)
  const opacity = Math.sin(Math.PI * phase / 1.7) ** 2
  ctx.save()
  ctx.translate(x, 0)
  ctx.scale(h / 200, h / 200)
  ctx.beginPath()
  ctx.moveTo(0, 0)
  for (const [u, v] of [[-7, 18], [-3, 16], [-14, 31], [-10, 29], [-22, 53], [-16, 49], [-33, 82]]) {
    ctx.lineTo(u, v)
  }
  ctx.moveTo(-14, 31)
  ctx.lineTo(-23, 36)
  ctx.lineTo(-30, 49)
  ctx.lineTo(-38, 53)
  ctx.strokeStyle = '#a2b9ff'
  ctx.lineWidth = 5
  ctx.globalAlpha = .28 * opacity
  ctx.stroke()
  ctx.strokeStyle = '#f4feff'
  ctx.lineWidth = 1.2
  ctx.globalAlpha = opacity
  ctx.stroke()
  ctx.restore()
}

// 低分辨率画布配合像素插值，像素数量和每帧工作量不随屏幕倍率增长。
export function createWeather(ctx, mode) {
  const { width: w, height: h } = ctx.canvas
  const amount = Math.min(280, Math.max(60, Math.round(w * h / 800)))
  const drops = particles(mode === 'glow' ? Math.round(amount / 4) : amount)
  return (time) => {
    ctx.clearRect(0, 0, w, h)
    if (mode === 'storm') lightning(ctx, w, h, time)
    for (const [i, { x, y, depth }] of drops.entries()) {
      const u = Math.round(w * x)
      const v = Math.round(h * y)
      const size = depth > .7 ? 2 : 1
      ctx.globalAlpha = .3 + .6 * depth
      ctx.fillStyle = '#fff'
      if (mode === 'glow') {
        const t = time * (.5 + depth) + i
        const left = u + Math.round(9 * Math.cos(t * .6))
        const top = Math.round(h * (.45 + .5 * y) + 7 * Math.sin(t))
        const alpha = .6 + .39 * Math.sin(2 * t)
        ctx.fillStyle = '#ffdb32'
        ctx.globalAlpha = .14 * alpha
        ctx.fillRect(left - 3, top - 3, size + 6, size + 6)
        ctx.globalAlpha = .4 * alpha
        ctx.fillRect(left - 1, top - 1, size + 2, size + 2)
        ctx.fillStyle = '#ffffac'
        ctx.globalAlpha = alpha
        ctx.fillRect(left, top, size, size)
      } else if (mode === 'stars') {
        ctx.globalAlpha = .52 + .34 * Math.sin(time * 2 + i)
        ctx.fillRect(u, Math.round(.45 * v), 1, 1)
        if (i % 8) continue
        const t = (time * (.66 + depth * .25) + y * 5) % 4
        if (t > 1) continue
        const left = Math.round(w * (.22 + .8 * x) - t * h * .48)
        const top = Math.round(h * (.06 + depth * .2 + t * .22))
        const opacity = Math.sin(t * Math.PI)
        for (let j = 0; j < 24; j++) {
          ctx.globalAlpha = opacity * (1 - j / 24)
          ctx.fillRect(left + j, top - Math.round(j * .46), 1, j < 5 ? 2 : 1)
        }
        ctx.globalAlpha = opacity
        ctx.fillRect(left - 1, top - 1, 3, 3)
      } else if (mode === 'snow') {
        const left = u + Math.round(9 * Math.sin(time + i))
        const top = Math.floor((v + time * (6 + depth * 16)) % h)
        ctx.fillRect(left, top, size, size)
        if (depth > .95) {
          ctx.fillRect(left - 1, top, 4, 1)
          ctx.fillRect(left, top - 1, 1, 4)
        }
      } else {
        const fall = v + time * (80 + depth * 115)
        const top = Math.floor(fall % h)
        const left = Math.floor((u + w - (fall * .2) % w) % w)
        ctx.globalAlpha = .2 + .45 * depth
        ctx.fillStyle = '#d4efff'
        ctx.fillRect(left, top, 1, size + 2)
        ctx.fillRect(left - 1, top + size + 2, 1, size + 1)
      }
    }
    ctx.globalAlpha = 1
  }
}

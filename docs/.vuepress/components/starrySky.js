// 在 480 × 216 的像素网格上绘制，静止的远景只画一次。
export const width = 480
export const height = 216

function spark(ctx, x, y, radius, color) {
  ctx.fillStyle = color
  ctx.fillRect(x - radius, y, radius * 2 + 1, 1)
  ctx.fillRect(x, y - radius, 1, radius * 2 + 1)
}

function night() {
  const layer = document.createElement('canvas')
  layer.width = width
  layer.height = height
  const ctx = layer.getContext('2d')
  let seed = 91
  function random() {
    seed = (seed * 16807) % 2147483647
    return seed / 2147483647
  }
  function box(x, y, w, h, color) {
    ctx.fillStyle = color
    ctx.fillRect(Math.round(x), Math.round(y), w, h)
  }
  const sky = ctx.createLinearGradient(0, 0, 0, 174)
  for (const [t, color] of [[0, '#080e32'], [.43, '#193576'], [.73, '#306796'], [.93, '#f49398'], [1, '#ffce97']]) {
    sky.addColorStop(t, color)
  }
  box(0, 0, width, height, sky)

  // 每列一条渐变光带，叠出起伏的极光。
  ctx.globalCompositeOperation = 'lighter'
  for (let x = 0; x < width; x++) {
    const y = 57 + 24 * Math.sin(.013 * x + 1.7) + 9 * Math.cos(.034 * x) + .075 * x
    const glow = ctx.createLinearGradient(0, y - 90, 0, y + 16)
    glow.addColorStop(0, '#0ab47b00')
    glow.addColorStop(.59, '#04b89566')
    glow.addColorStop(.81, '#19ffb7ab')
    glow.addColorStop(.85, '#61ede0ae')
    glow.addColorStop(1, '#69a4eb00')
    ctx.globalAlpha = (.45 + .19 * Math.cos(x * .037) + random() * .17) * (1 - x / 650)
    box(x, 0, 1, 160, glow)
  }
  ctx.globalAlpha = 1
  for (let i = 0; i < 400; i++) {
    const x = Math.floor(random() * width)
    const y = Math.floor(random() * 144)
    if (i % 21 === 0) spark(ctx, x, y, 1, '#c2f4ffbc')
    else box(x, y, 1, 1, random() > .64 ? '#ffe7a9cb' : '#cbe7ff77')
  }
  ctx.globalCompositeOperation = 'source-over'

  // 层层山脊，亮面和雪线跟随山脊的坡度。
  function ridge(peaks, shade, light, snow) {
    let j = 1
    let noise = 0
    for (let x = 0; x < width; x++) {
      if (x > peaks[j][0]) j++
      const [a, low] = peaks[j - 1]
      const [b, high] = peaks[j]
      noise = noise * .84 + (random() - .5) * 3
      const top = Math.round(low + (high - low) * (x - a) / (b - a) + noise)
      box(x, top, 1, height - top, shade)
      if (low < high) box(x, top, 1, 10 + Math.round(random() * 7), light)
      if (snow && top < 141) {
        const depth = Math.round((141 - top) * (.13 + .25 * random()))
        box(x, top, 1, depth, low < high ? snow : light)
      }
    }
  }
  ridge([[0,146],[56,118],[101,147],[144,134],[195,160],[222,144],[253,156],
    [302,123],[336,145],[386,106],[427,135],[480,117]], '#324685', '#6869a6', '#e3c8df')
  ridge([[0,114],[34,129],[59,114],[116,158],[145,150],[206,176],[255,164],
    [302,151],[331,157],[374,130],[398,145],[453,97],[480,120]], '#1b3265', '#364f83', '#abb6df')
  ridge([[0,133],[94,167],[132,164],[234,191],[353,167],[408,152],[480,155]], '#132456', '#1c3361')
  for (let i = 0; i < 68; i++) {
    const x = 112 + random() * 256
    const y = 192 - Math.abs(224 - x) * .14 + random() * 9
    box(x, y, i % 3 ? 1 : 2, 1, i % 4 ? '#ffb55f' : '#ffecaa')
  }

  function pine(x, base, h, color) {
    box(x, base - h, 1, h, color)
    for (let y = 2; y < h - 2; y++) {
      const w = Math.floor(y * (.11 + .09 * ((y % 6) / 5)) + random())
      box(x - w, base - h + y, 2 * w + 1, 1, color)
    }
  }
  for (let x = 0; x < width; x += 2) {
    const base = Math.round(212 - 35 * Math.pow(Math.abs(x - 240) / 240, 1.5) + 4 * Math.sin(x / 23))
    box(x, base, 2, height - base, '#080f2c')
    pine(x, base + 2, Math.floor(4 + random() * (9 + Math.abs(x - 240) * .07)), '#080f2c')
  }
  for (const [x, h] of [[3, 64], [24, 85], [41, 46], [83, 50], [421, 58], [449, 88], [465, 55], [479, 76]]) {
    pine(x, height, h, '#050b23')
  }
  return layer
}

export function createSky(canvas) {
  canvas.width = width * 3
  canvas.height = height * 3
  const ctx = canvas.getContext('2d')
  ctx.scale(3, 3)
  ctx.imageSmoothingEnabled = false
  const background = night()

  return function draw(trail, target, showTarget) {
    ctx.drawImage(background, 0, 0)
    const { x, y } = trail.at(-1)
    ctx.globalCompositeOperation = 'lighter'
    for (let i = 0; i < trail.length - 1; i += 2) {
      const t = i / trail.length
      const p = trail[i]
      const dx = Math.cos(p.age * 137) * (1 - t)
      const dy = Math.sin(p.age * 293) * (1 - t)
      ctx.globalAlpha = Math.sin(Math.PI * t) * .8
      spark(ctx, Math.round(p.x + dx * 16), Math.round(p.y + dy * 23), i % 12 ? 0 : 1, '#ffbf78')
    }
    ctx.globalAlpha = 1
    ctx.lineCap = 'round'
    for (const [weight, color] of [[12, '#ff682614'], [5, '#ff7a4266'], [1.6, '#fff2aaa0']]) {
      for (let i = 1; i < trail.length; i++) {
        const t = i / trail.length
        const a = trail[i - 1]
        const b = trail[i]
        ctx.beginPath()
        ctx.moveTo(a.x, a.y)
        ctx.lineTo(b.x, b.y)
        ctx.globalAlpha = t * t
        ctx.lineWidth = weight * t
        ctx.strokeStyle = color
        ctx.stroke()
      }
    }
    ctx.globalAlpha = 1
    const glow = ctx.createRadialGradient(x, y, 0, x, y, 22)
    glow.addColorStop(0, '#ffec9a')
    glow.addColorStop(.26, '#ffac42a8')
    glow.addColorStop(1, '#ff7b2100')
    ctx.fillStyle = glow
    ctx.fillRect(x - 22, y - 22, 44, 44)
    ctx.globalCompositeOperation = 'source-over'
    ctx.fillStyle = '#fffde4'
    for (let row = -9; row <= 9; row++) {
      const half = [8, 5, 3, 2, 1, 1, 0, 0, 0, 0][Math.abs(row)]
      ctx.fillRect(Math.round(x) - half, Math.round(y) + row, 2 * half + 1, 1)
    }
    if (showTarget) {
      ctx.strokeStyle = '#ffffffdc'
      ctx.lineWidth = .85
      ctx.setLineDash([2, 2])
      ctx.beginPath()
      ctx.arc(target.x, target.y, 11, 0, 2 * Math.PI)
      ctx.stroke()
      ctx.setLineDash([])
    }
  }
}

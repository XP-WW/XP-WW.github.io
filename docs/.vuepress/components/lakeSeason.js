// 同一套像素枝条按季节开花、长叶或积雪。树冠只在画布尺寸或季节变化时绘制。
const colors = {
  spring: ['#ad426c', '#df6696', '#ff9bbc', '#ffcad7', '#fff1f0'],
  summer: ['#092b54', '#105467', '#147978', '#50ad72', '#aeda64'],
  autumn: ['#872e39', '#bf3d2b', '#ef6830', '#ff9d2d', '#ffce61'],
  winter: ['#254373', '#5170a7', '#97bcec', '#cee8fd', '#f4fcff'],
}

function canopy(ctx, season, scale) {
  const palette = colors[season]
  const { width, height } = ctx.canvas
  let seed = 278
  const random = () => (seed = seed * 16807 % 2147483647) / 2147483647
  function pixel(x, y, w, h, fill) {
    ctx.fillStyle = fill
    ctx.fillRect(width - Math.round((x + w) * scale), Math.round(y * scale),
      Math.ceil(w * scale), Math.ceil(h * scale))
  }

  for (const [x, y, length, rise, thickness] of [
    [0, 57, 58, -33, 6], [43, 32, 60, -21, 3], [30, 37, 20, -37, 3],
    [6, 45, 38, -16, 4], [13, 41, 22, 4, 2], [78, 19, 33, 2, 1],
  ]) {
    for (let i = 0; i < length; i++) {
      const top = y + rise * i / length + Math.sin(i / 6)
      const size = Math.max(1, thickness * (1 - i / length))
      pixel(x + i, top, 1, size, '#281f41')
      if (size > 1) pixel(x + i, top - 1, 1, 1, season === 'winter' ? '#d0e8ff' : '#80505c')
    }
  }

  for (const [x, y, size] of [[12, 6, 32], [38, 8, 26], [63, 4, 19], [84, 7, 17],
    [106, 14, 10], [124, 3, 13], [11, 29, 17], [37, 39, 8], [3, 52, 11]]) {
    for (let i = 0; i < size * 12; i++) {
      const dx = (random() * 2 - 1) * size
      const dy = (random() * 2 - 1) * size * .74
      if (dx ** 2 + dy ** 2 * 1.7 > size ** 2) continue
      const shade = Math.min(4, Math.max(0, Math.floor(1 + random() * 3 - dy / size * 2)))
      const w = 1 + Math.floor(random() * 5)
      pixel(x + dx, y + dy, w, w / 2, palette[shade])
      if (season === 'spring' && random() < .07) {
        pixel(x + dx, y + dy - 1, 1, 3, '#ffe3f4')
        pixel(x + dx - 1, y + dy, 3, 1, '#fffafb')
        pixel(x + dx, y + dy, 1, 1, '#ffbb4f')
      }
    }
  }

  // 岸边积雪与散落的花瓣、叶片。让湖面及原图中的人物保持清晰。
  for (let i = 0; i < 120; i++) {
    const x = random() * width * .66
    const y = Math.floor(random() * height * .036)
    const size = Math.round(scale * (1 + 2 * random()))
    ctx.fillStyle = palette[2 + Math.floor(random() * 3)]
    ctx.fillRect(width - x, height - y, size * (season === 'winter' ? 4 : 1), size)
  }
}

export function createSeason(ctx, season, breeze) {
  const { width, height } = ctx.canvas
  const scale = Math.min(width / 260, height / 166)
  const layer = document.createElement('canvas')
  layer.width = width
  layer.height = height
  canopy(layer.getContext('2d'), season, scale)
  const falling = breeze && (season === 'spring' || season === 'autumn')
  const count = Math.min(48, Math.max(12, Math.floor(width * height / 2800)))
  return time => {
    ctx.drawImage(layer, 0, 0)
    if (!falling) return
    for (let i = 0; i < count; i++) {
      const t = time * (.8 + (i % 7) * .12)
      const y = Math.floor((i * 71 + t * 10) % height)
      const x = Math.floor((width * 2 + i * 59 - y * .47 + Math.cos(i + t) * 8) % width)
      const size = Math.max(1, Math.round(scale * (1 + i % 3 * .4)))
      const flip = Math.sin(t * 2 + i) < 0 ? -1 : 1
      ctx.fillStyle = colors[season][i % 3 + 2]
      ctx.fillRect(x, y, size * 2, size)
      ctx.fillRect(x + size * flip, y + size, size, size)
      if (season === 'autumn') {
        ctx.fillRect(x, y - size, size, size * 3)
        ctx.fillStyle = '#b54a29'
        ctx.fillRect(x, y + size, 1, 2)
      }
    }
  }
}

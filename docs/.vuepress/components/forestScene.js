import { createLake } from './pixelLake.js'

// 与湖面实验相同的山村和倒影。在近岸多留一片草地，按像素绘制树冠、树干和投影。
export const width = 256
export const height = 180
const colors = [
  ['#8c4065', '#d56e9c', '#ffacc3', '#fff1d9'],
  ['#0d4754', '#0b7776', '#35b99b', '#98eca5'],
  ['#945028', '#d78b2f', '#ffcd4c', '#fff7a5'],
  ['#92354b', '#dc4c47', '#ff8652', '#ffcf86'],
]

export function paintForest(canvas, trees, night) {
  const ctx = canvas.getContext('2d')
  createLake(canvas, night)((y, t) => 2 * Math.sin(y * .8 - t), 1)
  let seed = 712
  const random = n => Math.floor((seed = seed * 16807 % 2147483647) * n / 2147483647)
  function rect(x, y, w, h, color) {
    ctx.fillStyle = color
    ctx.fillRect(x, y, w, h)
  }
  const meadow = night ? ['#395c80', '#274664', '#142654'] : ['#94bc5d', '#60965a', '#245558']
  const turf = ctx.createLinearGradient(0, 94, 0, height)
  meadow.forEach((color, i) => turf.addColorStop(i / 2, color))
  ctx.fillStyle = turf
  for (let x = 0; x < width; x++) {
    const edge = Math.round(93 + 4 * Math.sin(x / 27) - 3 * Math.cos(x / 8)) + random(2)
    ctx.fillRect(x, edge, 1, height - edge)
  }
  for (let i = 0; i < 1250; i++) {
    const x = random(width), y = 102 + random(height - 102)
    const shade = i % 3 ? '#071f4329' : '#ebffab24'
    rect(x, y, 1 + random(5), 1, shade)
    if (i % 8 === 0) {
      rect(x, y - 2, 1, 2, shade)
      rect(x + 2, y - 1, 1, 1, shade)
    }
    if (i % 38 === 0) {
      rect(x, y, 1, 3, meadow[2])
      rect(x - 1, y - 1, 2, 2, i % 4 ? '#ffd191' : '#fff2bf')
    }
  }
  for (const tree of trees) drawTree(tree)
  // 有高低起伏的前景草丛。
  for (let x = 0; x < width; x += 2) {
    const size = Math.round(4 + 3 * Math.cos(x / 14)) + random(4)
    rect(x, height - size, 2, size, night ? '#141e44' : '#21454b')
    if (x % 10 === 0) rect(x, height - size - 2, 2, 2, '#ffda7b')
  }

  function drawTree({ x, y, stage, kind }) {
    // 层叠的树冠有相同的明暗方向，种下新树后原来的树形保持稳定。
    seed = x * 279 + y
    const [shadow, shade, leaf, light] = colors[kind]
    const spread = [7, 12, 17][stage]
    const trunk = [9, 15, 21][stage]
    const bark = '#552842'
    rect(x - spread, y - 2, spread * 2, 4, '#10173580')
    rect(x - spread + 3, y - 3, spread * 2 - 6, 1, '#10173580')
    rect(x - 1 - stage, y - trunk, 3 + 2 * stage, trunk, bark)
    rect(x - 1 - stage, y - trunk, stage + 1, trunk - 1, '#cd7247')
    if (stage) rect(x - 2 - stage, y - 2, stage * 2 + 5, 2, bark)

    if (kind === 1) {
      for (let level = 0; level < stage + 2; level++) {
        const half = spread - 3 * level
        const base = y - 6 - level * (stage + 5)
        for (let i = 0; i <= half; i++) {
          const span = i + random(2)
          const top = base - half + i
          rect(x - span, top, 2 * span + 1, 1, i > half - 3 ? shadow : shade)
          if (i <= half - 3) rect(x - span, top, span + random(4), 1, i < 3 ? light : leaf)
        }
      }
      return
    }

    // 像素叶簇。
    function crown(cx, cy, radius) {
      for (let j = -radius; j <= radius; j++) {
        const span = Math.round(Math.sqrt(radius ** 2 - j ** 2)) + random(2)
        for (let i = -span; i <= span; i++) {
          const tone = (j + i * .36 + random(4) - 2) / radius
          rect(cx + i, cy + j, 1, 1, tone > .66 ? shadow : tone > .1 ? shade : tone > -.8 ? leaf : light)
        }
      }
    }
    const r = 3 + stage * 3
    crown(x, y - trunk + 1, r)
    crown(x - r, y - trunk, r)
    crown(x + r, y - trunk - 2, r)
    crown(x, y - trunk - r, r + 1)
  }
}

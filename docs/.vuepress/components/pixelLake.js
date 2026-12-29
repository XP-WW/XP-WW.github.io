export const width = 256
export const shore = 64
export const depth = 48
const margin = 12

// 在屏幕两侧多画 12 列，平移时始终有像素可取。
export function createLake(canvas, night) {
  const scene = document.createElement('canvas')
  scene.width = width + margin * 2
  scene.height = shore
  const pen = scene.getContext('2d')
  const ctx = canvas.getContext('2d')
  ctx.imageSmoothingEnabled = false
  pen.translate(margin, 0)

  function rect(x, y, w, h, color) {
    pen.fillStyle = color
    pen.fillRect(x, y, w, h)
  }

  const sky = pen.createLinearGradient(0, 0, 0, shore)
  const colors = night
    ? ['#10143e', '#31429b', '#8264ce', '#ffa4a2']
    : ['#4946a0', '#c86eae', '#ff9577', '#ffdd91']
  colors.forEach((color, i) => sky.addColorStop(i / 3, color))
  rect(-margin, 0, scene.width, shore, sky)
  for (let i = 1; i < (night ? 86 : 28); i++) {
    const x = i * 89 % width
    const y = i * i * 11 % 43
    rect(x, y, 1, 1, '#ffffff99')
    if (i % 13 === 0) {
      rect(x - 1, y, 3, 1, '#ffffff77')
      rect(x, y - 1, 1, 3, '#ffffff77')
    }
  }

  // 用整行画圆，放大时保留像素边缘。
  const light = night ? '#fffcd7' : '#fff4af'
  for (const radius of [23, 17, 12]) {
    for (let y = -radius; y <= radius; y++) {
      const x = Math.round(Math.sqrt(radius ** 2 - y ** 2))
      rect(165 - x, 33 + y, x * 2 + 1, 1, radius === 12 ? light : light + '1a')
    }
  }
  for (const [x, y, size] of [[34, 18, 42], [97, 34, 24], [190, 27, 36], [157, 40, 29]]) {
    const cloud = night ? '#fbd6ff44' : '#ffdbab99'
    rect(x, y, size, 1, cloud)
    rect(x + 8, y - 2, size - 14, 2, cloud)
    rect(x - 7, y + 2, 12, 1, cloud)
  }

  function ridge(points, color) {
    for (let i = 1; i < points.length; i++) {
      const [a, h] = points[i - 1]
      const [b, k] = points[i]
      for (let x = a; x < b; x++) {
        const top = Math.round(h + (x - a) * (k - h) / (b - a) + Math.sin(x * 1.7) * .7)
        rect(x, top, 1, shore - top, color)
      }
    }
  }
  ridge([[-12, 37], [33, 48], [81, 24], [97, 37], [107, 33], [152, 54], [187, 45], [212, 30], [230, 39], [268, 22]], night ? '#454297' : '#ac5990')
  ridge([[-12, 25], [24, 39], [46, 35], [80, 49], [103, 44], [153, 60], [194, 51], [241, 34], [268, 39]], night ? '#2d3174' : '#634384')
  const ink = night ? '#101537' : '#29204c'
  ridge([[-12, 45], [43, 56], [78, 54], [103, 60], [160, 64], [223, 57], [268, 46]], ink)

  for (const [x, base] of [[42, 55], [56, 55], [83, 56], [97, 59], [206, 60], [219, 58]]) {
    rect(x, base - 6, 11, 7, ink)
    for (let i = 0; i < 5; i++) rect(x + i - 1, base - 6 - i, 13 - i * 2, 1, night ? '#312a64' : '#8b395f')
    rect(x + 2, base - 4, 2, 3, '#ffbd55')
    rect(x + 7, base - 4, 2, 3, '#fff8b6')
  }
  for (const [x, top] of [[-2, 15], [8, 4], [20, 22], [31, 33], [73, 38], [113, 48], [236, 35], [247, 17], [260, 8]]) {
    rect(x, top, 1, shore - top, ink)
    for (let y = 1; y < shore - top - 4; y++) {
      const w = Math.floor(y * .21 + y % 6 * .48)
      rect(x - w, top + y, w * 2 + 1, 1, ink)
    }
  }

  const water = ctx.createLinearGradient(0, shore, 0, shore + depth)
  water.addColorStop(0, '#32339b22')
  water.addColorStop(1, '#151f54aa')
  ctx.drawImage(scene, -margin, 0)

  return (wave, t) => {
    // 先算完整帧，再动笔。公式出错时保留上一帧。
    const shifts = []
    for (let y = 0; y < depth; y++) {
      const dx = Math.round(wave(y, t))
      shifts.push(Math.max(-margin, Math.min(margin, dx)))
    }
    shifts.forEach((dx, y) => {
      ctx.drawImage(scene, margin - dx, shore - 1 - y, width, 1, 0, shore + y, width, 1)
    })
    ctx.fillStyle = water
    ctx.fillRect(0, shore, width, depth)
  }
}

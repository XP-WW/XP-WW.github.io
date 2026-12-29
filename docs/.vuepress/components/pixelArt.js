// 按长边确定网格。小图不放大采样，避免产生空格子。
export function gridSize(width, height, cells) {
  const ratio = Math.min(1, cells / Math.max(width, height))
  return {
    width: Math.max(1, Math.round(width * ratio)),
    height: Math.max(1, Math.round(height * ratio)),
  }
}

export function sampleBlocks({ width, height, data }, cells) {
  const { width: cols, height: rows } = gridSize(width, height, cells)
  const pixels = new Uint8ClampedArray(cols * rows * 4)
  let offset = 0
  for (let y = 0; y < rows; y++) {
    const top = Math.floor(y * height / rows)
    const bottom = Math.floor((y + 1) * height / rows)
    for (let x = 0; x < cols; x++) {
      const left = Math.floor(x * width / cols)
      const right = Math.floor((x + 1) * width / cols)
      let r = 0, g = 0, b = 0, alpha = 0
      for (let j = top; j < bottom; j++) {
        for (let i = (j * width + left) * 4, end = (j * width + right) * 4; i < end; i += 4) {
          const a = data[i + 3]
          r += data[i] * a
          g += data[i + 1] * a
          b += data[i + 2] * a
          alpha += a
        }
      }
      // 颜色按不透明度加权，避免透明背景的 RGB 污染边缘。
      if (alpha) {
        pixels[offset] = Math.round(r / alpha)
        pixels[offset + 1] = Math.round(g / alpha)
        pixels[offset + 2] = Math.round(b / alpha)
        pixels[offset + 3] = Math.round(alpha / ((bottom - top) * (right - left)))
      }
      offset += 4
    }
  }
  return { width: cols, height: rows, data: pixels }
}

const bayer = [
   0,  8,  2, 10,
  12,  4, 14,  6,
   3, 11,  1,  9,
  15,  7, 13,  5,
]

export function mapColors({ width, data }, palette, dither) {
  if (!palette.length) return data
  const result = data.slice()
  for (let i = 0; i < data.length; i += 4) {
    if (!data[i + 3]) continue
    const x = (i / 4) % width
    const y = Math.floor(i / 4 / width)
    const bias = dither ? (bayer[(y % 4) * 4 + x % 4] - 7.5) / 16 : 0
    // 让任意色相都能用同一套深浅层次重画，避免蓝天在暖色板中被压到暗部。
    const gray = (299 * data[i] + 587 * data[i + 1] + 114 * data[i + 2]) / 1000
    const level = Math.round(gray / 255 * (palette.length - 1) + bias)
    result.set(palette[level], i)
  }
  return result
}

// Natural Earth 1:10m Shaded Relief（公有领域，SRTM Plus 地形晕渲）
// https://www.naturalearthdata.com/downloads/10m-raster-data/10m-shaded-relief/
// https://www.naturalearthdata.com/about/terms-of-use/
// 手动更新即可，站点构建和访问不需要联网获取栅格。
// curl -fL https://naturalearth.s3.amazonaws.com/10m_raster/SR_HR.zip -o /tmp/SR_HR.zip
// unzip /tmp/SR_HR.zip SR_HR.tif -d /tmp
// node scripts/build-relief.mjs /tmp/SR_HR.tif
import { mkdir } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'

const input = process.argv[2]
if (!input) throw new Error('请指定 Natural Earth 的 SR_HR.tif 文件路径')
const raster = sharp(input)
const meta = await raster.metadata()
if (meta.width !== 21600 || meta.height !== 10800 || meta.channels !== 1) {
  throw new Error('需要 21600 × 10800 的全球灰度地形栅格 SR_HR.tif')
}

// SR_HR.tfw 标明了每度 60 格。四条边界对应像素的外缘。
// 与 build-atlas.py 的范围一致，给窄屏和横向全屏预留地形。
const [west, south, east, north] = [74, 0, 138, 50]
const samples = meta.width / 360
const width = (east - west) * samples
const rows = (north - south) * samples
const source = await raster.extract({
  left: (west + 180) * samples, top: (90 - north) * samples, width, height: rows,
}).greyscale().raw().toBuffer()

// 逆投影到源栅格。经度无需变换，纬向对相邻两条扫描线进行线性插值。
const rad = Math.PI / 180
const mercator = lat => Math.asinh(Math.tan(lat * rad))
const top = mercator(north)
const extent = top - mercator(south)
const height = Math.round(extent / rad * samples)
const pixels = new Uint8ClampedArray(width * height)
for (let y = 0; y < height; y++) {
  const lat = Math.atan(Math.sinh(top - (y + 0.5) * extent / height)) / rad
  const row = Math.max(0, Math.min(rows - 1, (north - lat) * samples - 0.5))
  const a = Math.floor(row)
  const b = Math.min(a + 1, rows - 1)
  const t = row - a
  for (let x = 0; x < width; x++) {
    const gray = source[a * width + x] * (1 - t) + source[b * width + x] * t
    // 源数据水面为 206。调至柔光模式下的中性灰，并展开窄得多的向阳坡色阶。
    pixels[y * width + x] = 128 + (gray - 206) * (gray > 206 ? 2.5 : 0.85)
  }
}

const dir = new URL('../docs/.vuepress/public/maps/', import.meta.url)
await mkdir(dir, { recursive: true })
const density = 46
const result = await sharp(pixels, { raw: { width, height, channels: 1 } })
  .resize((east - west) * density, Math.round(extent / rad * density), { fit: 'fill' })
  .webp({ quality: 50, effort: 6 })
  .toFile(fileURLToPath(new URL('relief.webp', dir)))
console.log(`地形晕渲 ${result.width} × ${result.height}，${result.size} 字节`)

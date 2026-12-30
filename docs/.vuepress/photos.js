import { mkdir, readdir, readFile } from 'node:fs/promises'
import { extname, join, parse } from 'node:path'
import sharp from 'sharp'
import { normalizeCaption } from './photoCaption.js'
import { validTakenAt } from './photoTimeline.js'
import { places } from './data/places.js'

// 仅处理相册目录的常规图片。导入临时文件让 Vite 管理内容指纹与缓存。
export async function preparePhotos(app) {
  const source = app.dir.source('../photos')
  const entries = await readdir(source, { withFileTypes: true })
  const notes = new Set(entries.filter(file => file.isFile() && file.name.endsWith('.txt')).map(file => file.name))
  const names = entries.filter(file => file.isFile() && /^\.(jpe?g|png|webp)$/i.test(extname(file.name)))
    .map(file => file.name).sort((a, b) => b.localeCompare(a, 'zh-CN', { numeric: true }))
  const dest = app.dir.temp('album')
  await mkdir(dest, { recursive: true })
  const imports = []
  const photos = []
  for (const [i, name] of names.entries()) {
    try {
      const image = sharp(join(source, name)).rotate()
      const { format } = await image.metadata()
      if (!['jpeg', 'png', 'webp'].includes(format)) throw new Error('不支持的图片格式')
      const resize = (size, quality, key) => image.clone()
        .resize(size, size, { fit: 'inside', withoutEnlargement: true })
        .webp({ quality }).toFile(join(dest, key + i + '.webp'))
      const { width, height } = await resize(2400, 85, 'full')
      const { width: thumbWidth } = await resize(800, 78, 'thumb')
      imports.push(`import full${i} from './album/full${i}.webp?no-inline'`,
        `import thumb${i} from './album/thumb${i}.webp?no-inline'`)
      async function readNote(suffix, label, valid) {
        if (!notes.has(name + suffix)) return ''
        try {
          const value = (await readFile(join(source, name + suffix), 'utf8')).trim()
          if (!value || !valid || valid(value)) return value
          console.warn(`[照片墙] ${name} 的${label}无效，已忽略。`)
        } catch (error) {
          console.warn(`[照片墙] 无法读取 ${name} 的${label}，${error.message}`)
        }
        return ''
      }
      const description = normalizeCaption(await readNote('.txt', '描述'))
      const place = await readNote('.place.txt', '地点', value => places.some(item => item.name === value))
      const takenAt = await readNote('.date.txt', '拍摄时间', validTakenAt)
      const meta = { id: name, title: parse(name).name, description, place, takenAt, width, height, thumbWidth }
      photos.push(`{ ...${JSON.stringify(meta)}, src: full${i}, thumb: thumb${i} }`)
    } catch (error) {
      console.warn(`[照片墙] 已跳过 ${name}，${error.message}`)
    }
  }
  await app.writeTemp('photos.js', [...imports, `export default [${photos.join(',\n')}]`].join('\n'))
}

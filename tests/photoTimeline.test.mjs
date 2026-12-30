import assert from 'node:assert/strict'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import sharp from 'sharp'
import { buildTimeline, formatTakenAt, validTakenAt } from '../docs/.vuepress/photoTimeline.js'
import { preparePhotos } from '../docs/.vuepress/photos.js'

test('只接受年月和真实的日历日期，保留站长手填的精度', () => {
  for (const value of ['2024-02', '2024-02-29', '2025-01-01', '2026-12-31']) {
    assert.equal(validTakenAt(value), true)
  }
  for (const value of [null, '', '2023-02-29', '2024-04-31', '2026-00', '2025-13', '2025-1', '2025-02-01T10:20Z']) {
    assert.equal(validTakenAt(value), false)
  }
  assert.equal(formatTakenAt('2024-03'), '2024 年 3 月')
  assert.equal(formatTakenAt('2024-03-15'), '2024 年 3 月 15 日')
})

test('未手填日期时不从文件名或 EXIF 推断，非法日期不会发布', async t => {
  const folder = await mkdtemp(join(tmpdir(), 'album-time-'))
  t.after(() => rm(folder, { recursive: true, force: true }))
  t.mock.method(console, 'warn', () => {})
  const path = join(folder, '2026-09-15.jpg')
  await sharp({ create: { width: 8, height: 8, channels: 3, background: '#036' } })
    .withExif({ IFD0: { DateTime: '2020:04:23 10:00:00' } }).jpeg().toFile(path)
  let output
  const app = {
    dir: { source: () => folder, temp: name => join(folder, name) },
    writeTemp: (_, text) => { output = text },
  }
  await preparePhotos(app)
  assert.match(output, /"takenAt":""/)
  assert.equal((await sharp(join(folder, 'album/full0.webp')).metadata()).exif, undefined)
  await writeFile(path + '.date.txt', '2024-02\n')
  await preparePhotos(app)
  assert.match(output, /"takenAt":"2024-02"/)
  await writeFile(path + '.date.txt', '2024-02-30\n')
  await preparePhotos(app)
  assert.match(output, /"takenAt":""/)
  assert.doesNotMatch(output, /2024-02-30/)
})

test('年月、城市可组合筛选，缩略图和幻灯片共用倒序，未标注照片排在最后', () => {
  const photos = [
    { id: 'a', place: '成都', takenAt: '2025-06' },
    { id: 'b', place: '三亚', takenAt: '2026-05-01' },
    { id: 'c', place: '', takenAt: '' },
    { id: 'd', place: '成都', takenAt: '2025-06-30' },
    { id: 'e', place: '成都', takenAt: '2025-06-30' },
  ]
  const ids = (month, city) => buildTimeline(photos, month, city).items.map(item => item.id)
  const { groups } = buildTimeline(photos)
  assert.deepEqual(groups.map(group => [group.key, group.start]), [['2026-05', 0], ['2025-06', 1], ['unknown', 4]])
  assert.deepEqual(ids(), ['b', 'd', 'e', 'a', 'c'])
  assert.deepEqual(ids('2025-06', '成都'), ['d', 'e', 'a'])
  assert.deepEqual(ids('2026-05', '成都'), [])
  assert.deepEqual(ids('', '三亚'), ['b'])
  assert.deepEqual(ids('unknown', 'unknown'), ['c'])
  assert.deepEqual(photos.map(photo => photo.id), ['a', 'b', 'c', 'd', 'e'])
})

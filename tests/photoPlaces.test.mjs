import assert from 'node:assert/strict'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import sharp from 'sharp'
import { preparePhotos } from '../docs/.vuepress/photos.js'
import { publishPhoto, signIn, signOut } from '../docs/.vuepress/components/photoPublisher.js'

test('相册只公开手选且已列入足迹的地点，不从照片名或描述推断', async t => {
  const folder = await mkdtemp(join(tmpdir(), 'album-places-'))
  t.after(() => rm(folder, { recursive: true, force: true }))
  t.mock.method(console, 'warn', () => {})
  await sharp({ create: { width: 8, height: 8, channels: 3, background: '#036' } })
    .png().toFile(join(folder, '成都.png'))
  await writeFile(join(folder, '成都.png.txt'), '海口\n')
  let output
  const app = {
    dir: { source: () => folder, temp: name => join(folder, name) },
    writeTemp: (_, text) => { output = text },
  }
  await preparePhotos(app)
  assert.match(output, /"description":"海口","place":""/)
  await writeFile(join(folder, '成都.png.place.txt'), '三亚\n')
  await preparePhotos(app)
  assert.match(output, /"place":"三亚"/)
  await writeFile(join(folder, '成都.png.place.txt'), '三亚\n未公开地点')
  await preparePhotos(app)
  assert.match(output, /"place":""/)
  assert.doesNotMatch(output, /未公开地点/)
})

async function mockPublisher(t) {
  const owner = { id: 127263448, login: 'XP-WW' }
  const entries = ['照片.jpg', '照片.jpg.txt', '照片.jpg.place.txt', '照片.jpg.date.txt']
    .map(name => ({ name, type: 'blob' }))
  const head = { oid: 'a', file: { object: { entries } } }
  let changes
  t.mock.method(globalThis, 'fetch', async (url, request) => {
    if (url.endsWith('/user')) return Response.json(owner)
    if (url.endsWith('/XP-WW.github.io')) return Response.json({ owner, permissions: { push: true } })
    const { variables } = JSON.parse(request.body)
    if (!variables) return Response.json({ data: { repository: { ref: { target: head } } } })
    changes = variables.input.fileChanges
    return Response.json({ data: { createCommitOnBranch: { commit: { oid: 'b' } } } })
  })
  t.after(signOut)
  await signIn('github_pat_test')
  return () => changes
}

test('单独取消照片的地点关联时不改描述与日期，禁止提交未列入足迹的地点', async t => {
  const existing = { id: '照片.jpg', description: '描述', place: '成都', takenAt: '2026-03' }
  const params = { existing, title: '照片', description: existing.description }
  const changes = await mockPublisher(t)
  await assert.rejects(publishPhoto({ ...params, place: '未公开' }), /请从公开足迹中选择地点/)
  assert.equal(changes(), undefined)
  await publishPhoto({ ...params, place: '' })
  assert.deepEqual(changes(), { additions: [], deletions: [{ path: 'photos/照片.jpg.place.txt' }] })
})

test('更新拍摄年月时保留地点与描述，清空日期只删除相应旁文件', async t => {
  const existing = { id: '照片.jpg', description: '描述', place: '成都', takenAt: '2026-03' }
  const params = { existing, title: '照片', description: existing.description }
  const changes = await mockPublisher(t)
  const reader = Object.getOwnPropertyDescriptor(globalThis, 'FileReader')
  t.after(() => {
    if (reader) Object.defineProperty(globalThis, 'FileReader', reader)
    else delete globalThis.FileReader
  })
  globalThis.FileReader = class {
    async readAsDataURL(blob) {
      this.result = 'data:;base64,' + Buffer.from(await blob.arrayBuffer()).toString('base64')
      this.onload()
    }
  }
  await assert.rejects(publishPhoto({ ...params, takenAt: '2025-02-29' }), /请填写有效的拍摄年月或日期/)
  assert.equal(changes(), undefined)
  const path = 'photos/照片.jpg.date.txt'
  await publishPhoto({ ...params, takenAt: '2024-02' })
  assert.deepEqual(changes(), { additions: [{ path, contents: Buffer.from('2024-02\n').toString('base64') }], deletions: [] })
  await publishPhoto({ ...params, takenAt: '' })
  assert.deepEqual(changes(), { additions: [], deletions: [{ path }] })
})

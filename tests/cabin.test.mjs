import assert from 'node:assert/strict'
import test from 'node:test'
import {
  badges, createLetter, letterPrefix, loadNotes, localDay,
  publicDraft, publicStars, starPrefix, starQuery, validDay,
} from '../docs/.vuepress/components/cabin.js'

test('未来信件只允许有效的未来日，按本地日历处理跨年与闰日', () => {
  const today = localDay(new Date(2026, 11, 31, 23, 59))
  assert.equal(today, '2026-12-31')
  assert.equal(localDay(new Date(2026, 11, 31, 23, 59), 1), '2027-01-01')
  assert.equal(localDay(new Date(2028, 1, 28), 1), '2028-02-29')
  assert.equal(validDay('2026-02-29'), false)
  for (const delivery of [today, '2027-02-29', '2025-01-01', '2027-03', null]) {
    assert.throws(() => createLetter('标题', '内容', delivery, today))
  }
  const letter = createLetter('  标题 ', '第一行\n第二行', '2027-01-01', today)
  assert.equal(letter.title, '标题')
  assert.equal(letter.read, false)
  assert.equal(letter.text, '第一行\n第二行')
  assert.throws(() => createLetter('  ', '内容', '2027-01-01', today))
  assert.throws(() => createLetter('标题', '字'.repeat(3001), '2027-01-01', today))
})

test('本机星星与信件分开读取，损坏的条目不影响其他记录', () => {
  const letter = createLetter('私密', '这封信只在本机', '2028-03-01', '2028-02-28')
  const data = {
    [letterPrefix + '1']: JSON.stringify(letter),
    [letterPrefix + '2']: 'invalid',
    [letterPrefix + '3']: JSON.stringify({ ...letter, delivery: '2027-02-29' }),
    [starPrefix + '1']: JSON.stringify({ date: '2028-01-03', text: '夏夜' }),
    [starPrefix + '2']: JSON.stringify({ date: '2028-01-04', text: '星光' }),
  }
  const keys = Object.keys(data)
  const storage = { length: keys.length, key: i => keys[i], getItem: key => data[key] }
  const stars = loadNotes(storage, starPrefix)
  assert.deepEqual(stars.map(s => s.text), ['星光', '夏夜'])
  assert.deepEqual(loadNotes(storage, letterPrefix), [{ ...letter, key: letterPrefix + '1' }])
})

test('公开留言只能前往指定仓库确认，换行、符号与中文完整保留', () => {
  const text = '湖畔 & 星光\n#1 + ?'
  const draft = new URL(publicDraft(text))
  assert.equal(draft.origin + draft.pathname, 'https://github.com/XP-WW/XP-WW.github.io/issues/new')
  assert.equal(draft.searchParams.get('body'), text)
  assert.ok(draft.searchParams.get('title').startsWith('【湖畔星光】'))
  assert.throws(() => publicDraft('  '))
  assert.throws(() => publicDraft('星'.repeat(141)))
  assert.equal(new URL(starQuery).origin, 'https://api.github.com')
})

test('只展示当前仓库的指定留言，过滤其他 Issue、PR、已关闭及超长内容', () => {
  const entry = {
    number: 17, user: { login: 'visitor' }, state: 'open',
    title: '【湖畔星光】 访客留言', body: '一颗星', created_at: '2026-12-30T00:00:00Z',
    repository_url: 'https://api.github.com/repos/XP-WW/XP-WW.github.io',
  }
  const patches = [{}, { title: '反馈' }, { state: 'closed' }, { pull_request: {} }, { repository_url: 'other' },
    { body: '星'.repeat(141) }, { user: null }, { number: -1 }, { created_at: 'invalid' }, { body: '   ' }]
  const actual = publicStars({ items: patches.map(patch => ({ ...entry, ...patch })) })
  assert.deepEqual(actual, [{ key: 'issue-17', text: '一颗星', author: 'visitor', date: '2026-12-30',
    url: 'https://github.com/XP-WW/XP-WW.github.io/issues/17' }])
  assert.throws(() => publicStars({}))
})

test('成就条目使用独立标识与站内入口', () => {
  assert.equal(new Set(badges.map(badge => badge.id)).size, badges.length)
  for (const item of badges) assert.match(item.path, /^\/(?!\/)/)
})

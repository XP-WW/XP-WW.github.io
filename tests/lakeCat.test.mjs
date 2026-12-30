import { test } from 'node:test'
import assert from 'node:assert/strict'
import { catState, interactCat } from '../docs/.vuepress/components/lakeCat.js'
import { seasonAt } from '../docs/.vuepress/components/useLakeScenery.js'

test('成都换季在当地月初零点，跨年仍为冬季', () => {
  for (const [month, before, after] of [
    ['03', 'winter', 'spring'], ['06', 'spring', 'summer'], ['09', 'summer', 'autumn'],
    ['12', 'autumn', 'winter'], ['01', 'winter', 'winter'],
  ]) {
    const start = Date.parse('2026-' + month + '-01T00:00:00+08:00')
    assert.equal(seasonAt(start - 1), before)
    assert.equal(seasonAt(start), after)
  }
})

test('亲密度达到 3 解锁跟随，达到 6 解锁围巾，休息时不会进食或跟随', () => {
  const play = (actions, start = catState()) => actions.reduce(interactCat, start)
  const kitten = play(['pet', 'feed', 'follow', 'scarf'])
  assert.deepEqual(kitten, { hearts: 2, sleeping: false, follow: false, scarf: false })
  const friend = play(['pet', 'follow'], kitten)
  assert.equal(friend.follow, true)
  const sleeping = play(['sleep', 'feed', 'pet', 'follow'], friend)
  assert.deepEqual(sleeping, { hearts: 3, sleeping: true, follow: false, scarf: false })
  const full = play(['sleep', 'pet', 'feed', 'feed', 'pet'], sleeping)
  assert.equal(full.hearts, 6)
  assert.equal(full.scarf, true)
  assert.equal(play(['scarf'], full).scarf, false)
  assert.deepEqual(catState(JSON.parse(JSON.stringify(full))), full)
})

test('恢复养成记录时只保留合法进度，未解锁的操作保持关闭', () => {
  assert.deepEqual(catState({ hearts: '6', follow: true, scarf: true }), catState())
  assert.deepEqual(catState(null), catState())
  assert.equal(catState({ hearts: 500 }).hearts, 6)
  assert.equal(catState({ hearts: 5, sleeping: true, follow: true }).follow, false)
})

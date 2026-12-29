import { test } from 'node:test'
import assert from 'node:assert/strict'
import { findCommands, mergeResults } from '../docs/.vuepress/components/commands.js'
import { places } from '../docs/.vuepress/data/places.js'

const actions = [{ title: '开始专注', group: '指令', action: 'start', keywords: '番茄钟' }]
const articles = [
  { path: '/posts/example.html', info: { title: '使用 JSON', tag: ['解析'], summary: '序列化对象' } },
]
const find = (query, group = '全部') => findCommands(query, group, actions, articles)

test('每个城市按名称或全称查找时直达选区，全文结果不重复推荐地图首页', () => {
  for (const { name, fullName } of places) {
    for (const query of [name, fullName]) {
      const local = find(query)
      assert.equal(decodeURIComponent(local[0].path), '/footprints.html?place=' + name)
      const expanded = mergeResults(local, [{ title: '数字足迹', contents: [{}] }], () => '/footprints.html', '全部')
      assert.deepEqual(expanded, local)
    }
  }
  assert.equal(find('海南 三亚')[0].title, '三亚')
})

test('工具别名、文章标签、操作和实验入口可筛选，优先显示标题匹配', () => {
  assert.equal(find('json')[0].path, '/tools/json.html')
  assert.equal(find('postman')[0].path, '/tools/http.html')
  assert.equal(find('解析', '文章')[0].path, articles[0].path)
  assert.equal(find('番茄钟', '指令')[0].action, 'start')
  assert.equal(find('弹簧')[0].path, '/lab.html?demo=star')
  assert.equal(find('JavaScript')[0].path, '/lab.html?demo=js')
  assert.equal(find('js')[0].path, '/lab.html?demo=js')
  assert.deepEqual(find('三亚', '工具'), [])
})

test('正文结果保留小节链接，去除重复入口，文章分类排除其他页面', () => {
  const paths = ['/posts/example.html', '/posts/example.html#json', '/projects.html']
  const hits = [{ title: '示例', contents: paths.map((path) => ({ path, display: [{ text: '正文' }] })) }]
  const results = mergeResults(find('序列化', '文章'), hits, hit => hit.path, '文章')
  assert.deepEqual(results.map(item => item.path), paths.slice(0, 2))
  assert.equal(results[1].detail, '正文')
})

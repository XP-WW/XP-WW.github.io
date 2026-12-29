<script setup>
import { computed, defineComponent, h, nextTick, ref } from 'vue'
import { RouteLink } from 'vuepress/client'
import { tools } from '../data/tools.js'
import { useFavorites } from './useFavorites.js'
import BrowseFilters from './BrowseFilters.vue'
import SiteIcon from './SiteIcon.vue'

const props = defineProps({ featured: Boolean })

// ---------- 图标（统一线性风格：24 视口 / 描边 / 圆角端点） ----------

const svg = (nodes) =>
  defineComponent({
    name: 'ToolIcon',
    render: () =>
      h(
        'svg',
        {
          viewBox: '0 0 24 24',
          fill: 'none',
          stroke: 'currentColor',
          'stroke-width': 1.8,
          'stroke-linecap': 'round',
          'stroke-linejoin': 'round',
          width: 22,
          height: 22,
          'aria-hidden': 'true',
        },
        nodes.map((n) => h(n.t, n.a)),
      ),
  })

const P = (d) => ({ t: 'path', a: { d } })
const L = (x1, y1, x2, y2) => ({ t: 'line', a: { x1, y1, x2, y2 } })
const C = (cx, cy, r) => ({ t: 'circle', a: { cx, cy, r } })
const StarIcon = svg([P('m12 2 3.1 6.3 7 1-5.1 5 1.2 7-6.2-3.4-6.2 3.4 1.2-7-5.1-5 7-1Z')])

const icons = {
  pixel: svg([P('M3 13V3h18v18H3v-8Zm0 4h4v-4h4v3h3V9h4v4h3'), P('M7 7h2v2H7z')]),
  json: svg([
    P('M8 3H7a2 2 0 0 0-2 2v4a2 2 0 0 1-2 2 2 2 0 0 1 2 2v4a2 2 0 0 0 2 2h1'),
    P('M16 3h1a2 2 0 0 1 2 2v4a2 2 0 0 0 2 2 2 2 0 0 0-2 2v4a2 2 0 0 1-2 2h-1'),
  ]),
  jwt: svg([
    P('M21 2l-2 2m-7.61 7.61a5.5 5.5 0 1 1-7.778 7.778 5.5 5.5 0 0 1 7.777-7.777zm0 0L15.5 7.5m0 0 3 3L22 7l-3-3m-3.5 3.5L19 4'),
  ]),
  base64: svg([P('m16 18 6-6-6-6'), P('m8 6-6 6 6 6')]),
  url: svg([
    P('M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71'),
    P('M14 11a5 5 0 0 0-7.54.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71'),
  ]),
  time: svg([C(12, 12, 10), P('M12 6v6l4 2')]),
  hash: svg([L(4, 9, 20, 9), L(4, 15, 20, 15), P('M10 3 8 21'), P('m16 3-2 18')]),
  uuid: svg([
    P('M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z'),
    P('m9 12 2 2 4-4'),
  ]),
  regex: svg([P('M3 5h18v14H3z'), P('M12 9.5v5'), P('m9.8 10.75 4.4 2.5'), P('m14.2 10.75-4.4 2.5')]),
  base: svg([{ t: 'ellipse', a: { cx: 8.5, cy: 12, rx: 2.8, ry: 4 } }, L(16, 8, 16, 16)]),
  color: svg([
    P('M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.9 0 1.7-.7 1.7-1.7 0-.5-.2-.9-.5-1.2a1.6 1.6 0 0 1-.4-1.1c0-.9.8-1.7 1.7-1.7h2.1c2.8 0 5.4-2.3 5.4-5.2C22 6 17.5 2 12 2z'),
    { t: 'circle', a: { cx: 7.3, cy: 10.3, r: 1.1, fill: 'currentColor', stroke: 'none' } },
    { t: 'circle', a: { cx: 12, cy: 7.3, r: 1.1, fill: 'currentColor', stroke: 'none' } },
    { t: 'circle', a: { cx: 16.7, cy: 10.3, r: 1.1, fill: 'currentColor', stroke: 'none' } },
  ]),
  unicode: svg([
    P('m5 8 6 6'),
    P('m4 14 6-6 2-3'),
    P('M2 5h12'),
    P('M7 2h1'),
    P('m22 22-5-10-5 10'),
    P('M14 18h6'),
  ]),
  case: svg([P('m4 4 8 0'), L(8, 4, 8, 20), P('m12.5 20 4-9 4 9'), P('M14 16.5h5')]),
  // 纸飞机（发送）
  http: svg([P('M22 2 11 13'), P('M22 2 15 22l-4-9-9-4Z')]),
}

const categories = ['全部', '已收藏', ...new Set(tools.map((tool) => tool.category))]
const current = ref('全部')
const keyword = ref('')
const grid = ref(null)
const resetButton = ref(null)
const { favorites, temporary, toggle } = useFavorites('VUEPRESS_TOOL_FAVORITES', tools)
const emptyFavorites = computed(() => current.value === '已收藏' && !favorites.value.length)

async function toggleFavorite(key, index, event) {
  const button = event.currentTarget
  toggle(key)

  // 取消收藏后卡片可能从当前列表消失，让键盘焦点停在相邻星标。
  if (button !== document.activeElement) return
  await nextTick()
  if (!grid.value) return
  if (button.isConnected) return button.focus({ preventScroll: true })
  const stars = grid.value.querySelectorAll('.favorite')
  const target = stars[index] ?? stars[index - 1] ?? resetButton.value
  target?.focus()
}

const results = computed(() => {
  const saved = favorites.value.map((key) => tools.find((tool) => tool.key === key))
  if (props.featured) {
    const recommended = tools.filter((tool) => !favorites.value.includes(tool.key))
    return [...saved, ...recommended].slice(0, 4)
  }
  const terms = keyword.value.toLowerCase().trim().split(/\s+/)
  const source = current.value === '已收藏' ? saved : tools
  return source.filter(({ name, category, desc, keywords }) => {
    if (current.value !== '全部' && current.value !== '已收藏' && category !== current.value) return false
    const text = [name, desc, keywords].join(' ').toLowerCase()
    return terms.every((term) => text.includes(term))
  })
})
</script>

<template>
  <div class="toolbox" :class="{ featured }">
    <template v-if="!featured">
      <header class="page-heading">
        <h1>工具箱</h1>
        <p>除 API 调试会请求你指定的地址外，其余工具均在浏览器本地处理数据。
          <RouteLink to="/lab.html">去湖畔实验室运行代码 →</RouteLink>
        </p>
      </header>
      <BrowseFilters
        v-model:category="current" v-model:query="keyword"
        :categories="categories" label="工具" :count="results.length"
      />
    </template>

    <div ref="grid" class="tool-grid">
      <div v-for="(tool, index) in results" :key="tool.key" class="tool-card panel">
        <RouteLink :to="tool.path" class="tool-link">
          <span class="tile" :style="{ '--tile-color': tool.color }">
            <component :is="icons[tool.key]" />
          </span>
          <span>
            <strong>{{ tool.name }}</strong>
            <span class="desc">{{ tool.desc }}</span>
          </span>
        </RouteLink>
        <button type="button" class="favorite"
          :aria-pressed="favorites.includes(tool.key)"
          :aria-label="(favorites.includes(tool.key) ? '取消收藏' : '收藏') + tool.name"
          :title="favorites.includes(tool.key) ? '取消收藏' : '收藏到常用工具'"
          @click="toggleFavorite(tool.key, index, $event)"
        ><StarIcon /></button>
      </div>
    </div>

    <div v-if="!results.length" class="empty panel">
      <template v-if="emptyFavorites">
        <StarIcon />
        <p>点亮工具右上角的星标，首页会优先展示最近收藏的 4 个工具。</p>
      </template>
      <template v-else>
        <SiteIcon name="search" :size="30" />
        <p>当前分类中没有匹配的工具</p>
      </template>
      <button ref="resetButton" type="button" class="site-button" @click="current = '全部'; keyword = ''">显示全部工具</button>
    </div>
    <p v-if="temporary" role="status" class="storage-notice">浏览器无法保存收藏，本次更改仅在刷新前有效。</p>
  </div>
</template>

<style scoped lang="scss">
.toolbox {
  container: toolbox / inline-size;
  &.featured { container-name: featured; }
}

.storage-notice {
  color: var(--vp-c-text-subtle);
  font-size: .86rem;
  margin: 24px 0 12px;
}

.tool-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: var(--card-gap);
}

.tool-card {
  position: relative;
  transition: transform .18s, box-shadow .18s, border-color .18s;

  &:hover {
    transform: translateY(-3px);
    box-shadow: 0 7px 16px rgb(33 63 104 / 7%);
    border-color: color-mix(in srgb, var(--vp-c-accent) 50%, var(--vp-c-border));
  }
}

.tool-link {
  display: flex;
  align-items: center;
  height: 100%;
  gap: 13px;
  padding: 21px 16px;
  border-radius: inherit;
  color: var(--vp-c-text);
  overflow-wrap: anywhere;

  strong {
    display: block;
    padding-right: 26px;
    font-size: 1.02rem;
    font-weight: 650;
  }
}

.favorite {
  display: grid;
  place-items: center;
  position: absolute;
  top: 4px;
  right: 4px;
  width: 40px;
  height: 40px;
  padding: 0;
  border: none;
  border-radius: 12px;
  color: var(--vp-c-text-subtle);
  background: transparent;
  cursor: pointer;

  svg { width: 18px; height: 18px; }
  &:hover { background: var(--vp-c-bg-soft); }
  &[aria-pressed='true'] {
    color: #d98b07;
    svg { fill: #ffc44d; }
  }
}

.tile {
  display: grid;
  place-items: center;
  flex-shrink: 0;
  width: 46px;
  height: 46px;
  border-radius: 13px;
  color: var(--tile-color);
  background: color-mix(in srgb, var(--tile-color) 11%, var(--vp-c-bg-elv));
  [data-theme='dark'] & { color: color-mix(in srgb, var(--tile-color) 68%, white); }
}

.desc {
  display: block;
  margin-top: 5px;
  font-size: .83rem;
  line-height: 1.5;
  color: var(--vp-c-text-subtle);
  font-weight: 400;
}

.empty {
  display: grid;
  justify-items: center;
  padding: 50px 12px;
  color: var(--vp-c-text-subtle);
  text-align: center;
  line-height: 1.7;
  button { cursor: pointer; }
}

@container toolbox (min-width: 1360px) {
  .tool-grid { grid-template-columns: repeat(5, minmax(0, 1fr)); }
}

@container toolbox (max-width: 1080px) {
  .tool-grid { grid-template-columns: repeat(3, minmax(0, 1fr)); }
}

@container toolbox (max-width: 800px) {
  .tool-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}

@container featured (min-width: 720px) and (max-width: 1080px) {
  .tool-link { flex-direction: column; align-items: flex-start; padding: 16px 14px; }
  .tool-link strong { padding-right: 0; }
  .tile { width: 40px; height: 40px; }
}

@container (width < 720px) {
  .tool-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}

@container (max-width: 560px) {
  .storage-notice { margin-top: 17px; }
  .tool-grid { gap: 12px; }
  .tool-link { flex-direction: column; align-items: flex-start; padding: 16px 12px; gap: 12px; }
  .tile { width: 40px; height: 40px; }
  .tool-link strong { padding-right: 0; font-size: .94rem; }
  .desc { font-size: .75rem; }
  .favorite { width: 44px; height: 44px; }
}

@container (max-width: 275px) {
  .tool-grid { grid-template-columns: minmax(0, 1fr); }
}
</style>

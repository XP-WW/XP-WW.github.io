<script setup>
import { computed, nextTick, ref } from 'vue'
import { useFavorites } from './useFavorites.js'
import BrowseFilters from './BrowseFilters.vue'
import SiteIcon from './SiteIcon.vue'
import { docs, shortcuts } from '../data/links.js'

const props = defineProps({ featured: Boolean })

const groups = ['全部', '已收藏', ...new Set(docs.map((doc) => doc.group))]
const group = ref('全部')
const query = ref('')
const grid = ref(null)
const resetButton = ref(null)
const docsByKey = new Map(docs.map((doc) => [doc.key, doc]))
const { favorites, temporary, toggle } = useFavorites('VUEPRESS_LINK_FAVORITES', docs)

async function toggleFavorite(key, index, event) {
  toggle(key)

  // 在「已收藏」中移除卡片后，让键盘焦点落到相邻星标或返回按钮。
  if (group.value !== '已收藏' || event.currentTarget !== document.activeElement) return
  await nextTick()
  if (!grid.value) return
  const stars = grid.value.querySelectorAll('.favorite')
  const target = stars[index] ?? stars[index - 1] ?? resetButton.value
  target?.focus()
}

async function showAll() {
  query.value = ''
  group.value = '全部'
  await nextTick()
  grid.value?.querySelector('.entry')?.focus()
}

const results = computed(() => {
  if (props.featured) {
    const keys = new Set([...favorites.value, ...shortcuts])
    return [...keys].map((key) => docsByKey.get(key)).filter(Boolean).slice(0, 6)
  }
  const source = group.value === '已收藏' ? favorites.value.map((key) => docsByKey.get(key)) : docs
  const terms = query.value.trim().toLowerCase().split(/\s+/)
  return source.filter((doc) => {
    if (group.value !== '全部' && group.value !== '已收藏' && group.value !== doc.group) return false
    const text = [doc.key, doc.name, doc.group, doc.desc].join(' ').toLowerCase()
    return terms.every((term) => text.includes(term))
  })
})
</script>

<template>
  <div class="directory" :class="{ compact: featured }">
    <template v-if="!featured">
      <header class="page-heading">
        <h1>开发导航</h1>
        <p>查阅官方文档、教程和 API 参考。最近收藏的 6 份文档会出现在首页。</p>
      </header>
      <BrowseFilters
        v-model:category="group" v-model:query="query"
        :categories="groups" label="文档" unit="份" :count="results.length"
      />
    </template>

    <p v-if="temporary && !featured" role="status" class="storage-notice">浏览器无法保存收藏，本次更改仅在刷新前有效。</p>
    <div ref="grid" class="links">
      <div v-for="(doc, index) in results" :key="doc.key" class="doc-card panel">
        <a class="entry" :href="doc.url" target="_blank" rel="noopener noreferrer">
          <img :src="'/links/' + doc.key + '.svg'" width="32" height="32" alt="" loading="lazy" />
          <span>
            <strong>{{ doc.name }} <SiteIcon name="external" :size="16" /></strong>
            <span v-if="!featured" class="description">{{ doc.desc }}</span>
          </span>
        </a>
        <button v-if="!featured" type="button" class="favorite"
          :aria-pressed="favorites.includes(doc.key)"
          :aria-label="(favorites.includes(doc.key) ? '取消收藏' : '收藏') + doc.name"
          :title="favorites.includes(doc.key) ? '取消收藏' : '收藏到首页开发导航'"
          @click="toggleFavorite(doc.key, index, $event)"
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" aria-hidden="true">
            <path d="m12 2 3.1 6.3 7 1-5.1 5 1.2 7-6.2-3.4-6.2 3.4 1.2-7-5.1-5 7-1Z" />
          </svg>
        </button>
      </div>
    </div>

    <div v-if="!results.length" class="empty panel">
      <p v-if="group === '已收藏' && !favorites.length">还没有收藏文档。点亮文档旁的星标，即可在这里找到它。</p>
      <p v-else>当前分类中没有匹配的文档</p>
      <button ref="resetButton" class="site-button" type="button" @click="showAll">显示全部文档</button>
    </div>
  </div>
</template>

<style scoped lang="scss">
.directory { container-type: inline-size; }

.links {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: var(--card-gap);
}

.doc-card {
  position: relative;
  transition: border-color .18s, transform .18s, box-shadow .18s;
  &:hover {
    transform: translateY(-3px);
    box-shadow: 0 7px 16px rgb(33 63 104 / 7%);
    border-color: color-mix(in srgb, var(--vp-c-accent) 50%, var(--vp-c-border));
  }
}

.entry {
  display: flex;
  align-items: center;
  height: 100%;
  gap: 14px;
  padding: 21px 50px 21px 18px;
  border-radius: inherit;
  color: var(--vp-c-text);
  overflow-wrap: anywhere;
  img { flex: none; }
  > span { flex: 1; }
  strong { display: flex; align-items: center; gap: 6px; font-weight: 650; }
  svg { color: var(--vp-c-text-subtle); }
  &:hover svg { color: var(--vp-c-accent); }
}

.favorite {
  display: grid;
  place-items: center;
  position: absolute;
  top: 4px;
  right: 4px;
  width: 44px;
  height: 44px;
  padding: 0;
  border: none;
  border-radius: 12px;
  color: var(--vp-c-text-subtle);
  background: transparent;
  cursor: pointer;
  &:hover { background: var(--vp-c-bg-soft); }
  &[aria-pressed='true'] {
    color: #d98b07;
    svg { fill: #ffc44d; }
  }
}

.directory :focus-visible { outline: 2px solid var(--vp-c-accent); outline-offset: 2px; }

.storage-notice {
  color: var(--vp-c-text-subtle);
  font-size: .86rem;
}

.description {
  display: block;
  margin-top: 5px;
  color: var(--vp-c-text-subtle);
  font-size: .83rem;
  line-height: 1.5;
  font-weight: 400;
}

.empty {
  display: grid;
  justify-items: center;
  padding: 40px 12px;
  text-align: center;
  color: var(--vp-c-text-subtle);
  button { cursor: pointer; }
}

.compact {
  .links { grid-template-columns: repeat(6, minmax(0, 1fr)); }
  .entry { gap: 10px; padding: 18px clamp(12px, 1.2cqw, 18px); }
  svg { margin-left: auto; }
  img { width: 26px; height: 26px; }
}

@container (max-width: 1180px) {
  .links, .compact .links { grid-template-columns: repeat(3, minmax(0, 1fr)); }
}

@container (max-width: 840px) {
  .links { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}

@container (max-width: 600px) {
  .entry { padding: 16px 50px 16px 16px; }
  .compact .links { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; }
  .compact .entry { padding: 14px 10px; gap: 7px; font-size: .875rem; }
  .compact img { width: 22px; height: 22px; }
}

@container (max-width: 540px) {
  .links { grid-template-columns: minmax(0, 1fr); }
}

@container (max-width: 324px) {
  .compact .entry { font-size: .8rem; gap: 5px; padding-inline: 8px; }
  .compact strong { gap: 3px; }
  .compact svg { width: 14px; height: 14px; }
  .compact img { width: 18px; height: 18px; }
}
</style>

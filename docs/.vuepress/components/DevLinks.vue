<script setup>
import { computed, ref } from 'vue'
import BrowseFilters from './BrowseFilters.vue'
import SiteIcon from './SiteIcon.vue'
import { docs, shortcuts } from '../data/links.js'

const props = defineProps({ featured: Boolean })

const groups = ['全部', ...new Set(docs.map((doc) => doc.group))]
const group = ref('全部')
const query = ref('')
const results = computed(() => {
  if (props.featured) return shortcuts.map((key) => docs.find((doc) => doc.key === key)).filter(Boolean)
  const terms = query.value.trim().toLowerCase().split(/\s+/)
  return docs.filter((doc) => {
    if (group.value !== '全部' && group.value !== doc.group) return false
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
        <p>从前端框架到服务部署，直接查阅官方文档、教程和 API 参考。</p>
      </header>
      <BrowseFilters
        v-model:category="group" v-model:query="query"
        :categories="groups" label="文档" unit="份" :count="results.length"
      />
    </template>

    <div class="links">
      <a v-for="doc in results" :key="doc.key" class="entry panel" :href="doc.url" target="_blank" rel="noopener noreferrer">
        <img :src="'/links/' + doc.key + '.svg'" width="32" height="32" alt="" loading="lazy" />
        <span>
          <strong>{{ doc.name }}</strong>
          <span v-if="!featured" class="description">{{ doc.desc }}</span>
        </span>
        <SiteIcon name="external" :size="16" />
      </a>
    </div>

    <div v-if="!results.length" class="empty panel">
      <p>当前分类中没有匹配的文档</p>
      <button class="site-button" type="button" @click="query = ''; group = '全部'">显示全部文档</button>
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

.entry {
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 21px 18px;
  color: var(--vp-c-text);
  transition: border-color .18s, transform .18s, box-shadow .18s;
  img { flex: none; }
  svg { margin-left: auto; color: var(--vp-c-text-subtle); }
  strong { font-weight: 650; }
  &:hover {
    transform: translateY(-3px);
    box-shadow: 0 7px 16px rgb(33 63 104 / 7%);
    border-color: color-mix(in srgb, var(--vp-c-accent) 50%, var(--vp-c-border));
    svg { color: var(--vp-c-accent); }
  }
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
  color: var(--vp-c-text-subtle);
  button { cursor: pointer; }
}

.compact {
  .links { grid-template-columns: repeat(6, minmax(0, 1fr)); }
  .entry { gap: 10px; padding: 18px clamp(12px, 1.2cqw, 18px); }
  img { width: 26px; height: 26px; }
}

@container (max-width: 1180px) {
  .links, .compact .links { grid-template-columns: repeat(3, minmax(0, 1fr)); }
}

@container (max-width: 840px) {
  .links { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}

@container (max-width: 600px) {
  .entry { padding: 16px; }
  .compact .links { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; }
  .compact .entry { padding: 14px 10px; gap: 7px; font-size: .875rem; }
  .compact img { width: 22px; height: 22px; }
}

@container (max-width: 540px) {
  .links { grid-template-columns: minmax(0, 1fr); }
}

@container (max-width: 324px) {
  .compact .entry { font-size: .8rem; gap: 5px; padding-inline: 8px; }
  .compact img { width: 18px; height: 18px; }
}
</style>

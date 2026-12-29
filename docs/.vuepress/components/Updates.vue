<script setup>
import { computed, nextTick, onBeforeUnmount, ref } from 'vue'
import { AutoLink, RouteLink } from 'vuepress/client'
import { feedUrl, updates } from '@temp/updates.js'
import SiteIcon from './SiteIcon.vue'

const props = defineProps({ featured: Boolean })
const filter = ref('全部')
const filters = ['全部', ...new Set(updates.map(({ type }) => type))]
const visible = computed(() => {
  if (props.featured) return updates.slice(0, 4)
  return filter.value === '全部' ? updates : updates.filter((item) => item.type === filter.value)
})

const copied = ref(false)
const manual = ref(false)
const address = ref(null)
let timer
async function copyFeed() {
  try {
    await navigator.clipboard.writeText(feedUrl)
    manual.value = false
    copied.value = true
    clearTimeout(timer)
    timer = setTimeout(() => { copied.value = false }, 2200)
  } catch {
    copied.value = false
    manual.value = true
    await nextTick()
    address.value?.select()
  }
}
onBeforeUnmount(() => clearTimeout(timer))
</script>

<template>
  <section class="updates" :class="{ featured }">
    <div v-if="featured" class="section-head">
      <h2 class="section-title"><SiteIcon name="activity" :size="25" />近期动态</h2>
      <RouteLink class="text-link" to="/updates.html">全部动态 <SiteIcon name="arrow" :size="16" /></RouteLink>
    </div>
    <header v-else class="page-heading">
      <h1>近期动态</h1>
      <p>这里记录项目的新版本、博客的变化和新发布的文章。<RouteLink to="/year.html">查看年度报告 →</RouteLink></p>
    </header>

    <div class="activity-body" :class="{ panel: featured }">
      <div class="timeline" :class="{ panel: !featured }">
        <div v-if="!featured" class="filters" role="group" aria-label="动态分类">
          <button v-for="type in filters" :key="type" type="button" :aria-pressed="filter === type" @click="filter = type">
            {{ type }}
          </button>
        </div>
        <ul>
          <li v-for="item in visible" :key="item.date + item.link" :data-type="item.type">
            <AutoLink class="event no-external-link-icon" :config="{ link: item.link, text: item.title }">
              <span class="meta">
                <span>{{ item.type }}</span>
                <time :datetime="item.date">{{ item.date.slice(0, 10).replaceAll('-', '.') }}</time>
              </span>
              <strong>{{ item.title }}
                <SiteIcon v-if="!featured" :name="item.link.startsWith('/') ? 'arrow' : 'external'" :size="17" />
              </strong>
              <span v-if="!featured && item.summary" class="summary">{{ item.summary }}</span>
            </AutoLink>
          </li>
        </ul>
      </div>

      <aside>
        <div class="subscribe" :class="{ panel: !featured }">
          <a href="/rss.xml" target="_blank" rel="noopener" title="打开 RSS 订阅源">
            <SiteIcon name="rss" :size="featured ? 19 : 22" /> RSS 订阅
          </a>
          <p v-if="!featured">把订阅地址添加到 RSS 阅读器，就能收到文章与项目的更新。</p>
          <button type="button" class="text-link" @click="copyFeed">
            <SiteIcon :name="copied ? 'check' : 'copy'" :size="16" />
            <span aria-live="polite">{{ copied ? '已复制' : '复制订阅地址' }}</span>
          </button>
          <input v-if="manual" ref="address" :value="feedUrl" readonly aria-label="请手动复制 RSS 订阅地址" @click="$event.target.select()" />
        </div>

        <template v-if="!featured">
          <nav v-if="filters.includes('文章')" class="panel" aria-label="浏览文章">
            <h2 class="section-title"><SiteIcon name="article" />浏览文章</h2>
            <div class="actions">
              <RouteLink to="/article/">全部文章</RouteLink>
              <RouteLink to="/category/">分类</RouteLink>
              <RouteLink to="/tag/">标签</RouteLink>
              <RouteLink to="/timeline/">时间轴</RouteLink>
            </div>
          </nav>
          <div class="panel">
            <h2 class="section-title"><SiteIcon name="message" />留言反馈</h2>
            <p>发现了问题，或者想在工具箱里添个新工具？欢迎在 GitHub 留言。</p>
            <a class="text-link" href="https://github.com/XP-WW/XP-WW.github.io/issues" target="_blank" rel="noopener noreferrer">
              前往 GitHub Issues <SiteIcon name="external" :size="16" />
            </a>
          </div>
        </template>
      </aside>
    </div>
  </section>
</template>

<style scoped lang="scss">
.activity-body {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(310px, 28%);
  align-items: start;
  gap: var(--column-gap);
}

.timeline, aside .panel {
  padding: clamp(22px, 2.3vw, 38px);
}

.filters {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  border-bottom: 1px solid var(--vp-c-border);
  padding-bottom: 20px;
  margin-bottom: 28px;
  button {
    cursor: pointer;
    background: transparent;
    color: var(--vp-c-text-mute);
    font-size: .92rem;
    font-weight: 550;
    border-radius: 9px;
    padding: 10px 16px;
    border: 0;
    &:hover { background: var(--vp-c-accent-soft); }
    &[aria-pressed='true'] { color: var(--vp-c-accent-text); background: var(--vp-c-accent-bg); }
  }
}

.timeline ul {
  margin: 0;
  list-style: none;
  padding: 0;
}

.timeline li {
  --signal: var(--vp-c-accent);
  position: relative;
  padding-left: 28px;
  &[data-type='项目发布'] { --signal: #13ad83; }
  &[data-type='文章'] { --signal: #9b75ea; }

  &:not(:last-child) {
    padding-bottom: 30px;
    &::before {
      content: '';
      position: absolute;
      inset: 12px auto -12px 5px;
      width: 1px;
      background: var(--vp-c-border);
    }
  }

  &::after {
    position: absolute;
    content: '';
    top: 7px;
    left: 1px;
    width: 9px;
    height: 9px;
    border-radius: 50%;
    background: var(--signal);
    box-shadow: 0 0 0 4px color-mix(in srgb, var(--signal) 13%, var(--vp-c-bg-elv));
  }
}

.event {
  display: flex;
  flex-direction: column;
  overflow-wrap: anywhere;
  gap: 5px;
  color: var(--vp-c-text);
  font-weight: 400;

  &:hover strong { color: var(--vp-c-accent); }
  strong {
    font-weight: 620;
    font-size: 1.16rem;
    line-height: 1.5;
    svg { vertical-align: -.1em; color: var(--vp-c-text-subtle); }
  }
}

.meta {
  display: flex;
  align-items: center;
  gap: 10px;
  color: var(--vp-c-text-subtle);
  font-size: .82rem;
  line-height: 22px;
  font-variant-numeric: tabular-nums;

  span {
    color: color-mix(in srgb, var(--signal) 60%, var(--vp-c-text));
    font-weight: 500;
    &::after { content: '·'; margin-left: 10px; color: var(--vp-c-text-subtle); }
  }
}

.summary, aside p {
  font-size: .94rem;
  line-height: 1.8;
  color: var(--vp-c-text-mute);
}

aside {
  display: grid;
  gap: var(--card-gap);

  h2, .subscribe a {
    font-size: 1.18rem;
    font-weight: 650;
  }
  .text-link { color: var(--vp-c-accent); }
  .actions { margin-top: 20px; font-size: .92rem; }
}

.subscribe {
  a {
    display: inline-flex;
    align-items: center;
    gap: 9px;
    color: var(--vp-c-text);
    svg { color: #f28536; }
    &:hover { color: var(--vp-c-accent); }
  }
  button { background: transparent; border: 0; padding: 0; cursor: pointer; }
  input {
    width: 100%;
    margin-top: 10px;
    padding: 6px;
    border: 1px solid var(--vp-c-border);
    border-radius: 6px;
    color: var(--vp-c-text);
    background: var(--vp-c-bg-soft);
  }
}

.featured {
  &, .activity-body, .timeline, ul { display: flex; flex-direction: column; }
  .activity-body, .timeline, ul { flex: 1; }
  .activity-body { align-items: stretch; gap: 0; padding: 0 24px; }
  .timeline { padding: 22px 0; }
  .timeline li:not(:last-child) { padding-bottom: 15px; flex: 1; }
  .event { gap: 2px; }
  strong { font-size: 1rem; }
  .meta { font-size: .8rem; order: 1; }
  .subscribe {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    justify-content: space-between;
    padding: 17px 0;
    gap: 8px;
    border-top: 1px solid var(--vp-c-border);
    a { font-size: .93rem; font-weight: 550; }
    button { font-size: .85rem; color: var(--vp-c-text-subtle); &:hover { color: var(--vp-c-accent); } }
  }
}

@media (min-width: 680px) and (max-width: 1249px) {
  .featured .timeline {
    ul {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 20px var(--column-gap);
    }
    li:not(:last-child) {
      padding-bottom: 0;
      &::before { display: none; }
    }
  }
}

@media (max-width: 940px) {
  .activity-body { grid-template-columns: minmax(0, 1fr); }
  aside { grid-template-columns: repeat(auto-fit, minmax(min(100%, 260px), 1fr)); }
}
@media (max-width: 600px) {
  .timeline, aside .panel { padding: 20px 16px; }
  .filters { gap: 4px; button { padding: 9px 10px; font-size: .84rem; } }
  .event strong { font-size: 1.06rem; }
  .summary { font-size: .9rem; }
  .featured .activity-body { padding: 0 18px; }
}
</style>

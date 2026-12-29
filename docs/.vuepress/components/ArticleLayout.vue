<script setup>
import { computed, nextTick, ref, watch } from 'vue'
import { RouteLink, usePageData, useRoute } from 'vuepress/client'
import { Layout } from 'vuepress-theme-hope/client'
import { useArticles } from 'vuepress-theme-hope/blog'
import { saveFrom, readToEnd, getPosition, savePosition } from './readingPosition.js'
import ArticleCard from './ArticleCard.vue'
import ReadingSettings from './ReadingSettings.vue'
import { useBookmarks } from './useBookmarks.js'
import SiteIcon from './SiteIcon.vue'

const page = usePageData()
const route = useRoute()
const { saved, toggle, warning } = useBookmarks()
const actions = ref(null)
const progress = ref(0)
const articles = useArticles()
const nextArticle = computed(() => {
  const items = articles.value.items
  const index = items.findIndex(item => item.path === page.value.path)
  if (index < 0 || items.length < 2) return null
  return items[(index + 1) % items.length]
})
const resumeAt = ref(0)
const longRead = ref(false)
const copied = ref(false)
const manualLink = ref('')
const linkField = ref(null)
let timer

function readingDistance(end) {
  return Math.max(0, window.scrollY) + end.getBoundingClientRect().top - window.innerHeight
}

async function resume() {
  const position = resumeAt.value
  resumeAt.value = 0
  await nextTick()
  if (actions.value) window.scrollTo({ top: readingDistance(actions.value) * position, behavior: 'instant' })
}

function dismiss() {
  resumeAt.value = 0
  savePosition(location.pathname, 0)
}

// Hope 切换文章时会替换正文。以文末操作条为终点，不计入评论和页脚。
watch(actions, (end, _, cleanup) => {
  progress.value = 0
  resumeAt.value = 0
  copied.value = false
  manualLink.value = ''
  if (!end) return

  const path = location.pathname
  if (!location.hash) resumeAt.value = getPosition(path)

  function measure() {
    const distance = readingDistance(end)
    longRead.value = distance >= window.innerHeight
    progress.value = distance > 0 ? Math.min(1, Math.max(0, window.scrollY) / distance) : 1
  }

  // 只在滚动后写入，避免首屏排版和窗口尺寸变化覆盖断点。
  let pending, saveTimer
  let finished = false
  function flush() {
    clearTimeout(saveTimer)
    if (pending !== undefined) savePosition(path, pending)
    pending = undefined
  }

  function onScroll() {
    if (location.pathname !== path) return
    measure()
    if (!longRead.value || finished || progress.value < saveFrom) return
    resumeAt.value = 0
    finished = progress.value >= readToEnd
    pending = finished ? 0 : progress.value
    clearTimeout(saveTimer)
    if (finished) flush()
    else saveTimer = setTimeout(flush, 250)
  }

  const observer = new ResizeObserver(measure)
  observer.observe(end.closest('main') ?? end.parentElement)
  window.addEventListener('scroll', onScroll, { passive: true })
  window.addEventListener('pagehide', flush)
  window.addEventListener('resize', measure)
  measure()
  cleanup(() => {
    flush()
    clearTimeout(timer)
    observer.disconnect()
    window.removeEventListener('scroll', onScroll)
    window.removeEventListener('pagehide', flush)
    window.removeEventListener('resize', measure)
  })
})

async function copyLink() {
  const article = actions.value
  const url = location.origin + location.pathname
  clearTimeout(timer)
  try {
    await navigator.clipboard.writeText(url)
    if (actions.value !== article) return
    manualLink.value = ''
    copied.value = true
    timer = setTimeout(() => { copied.value = false }, 2000)
  } catch {
    if (actions.value !== article) return
    copied.value = false
    manualLink.value = url
    await nextTick()
    linkField.value?.select()
  }
}
</script>

<template>
  <Layout>
    <template #contentBefore>
      <ReadingSettings :key="page.path">
        <aside v-if="resumeAt && longRead && progress < saveFrom && !route.hash"
          class="resume-reading" aria-label="上次阅读位置" @keydown.esc.stop="resumeAt = 0">
          <button type="button" @click="resume">
            <SiteIcon name="article" :size="16" />
            从 {{ Math.round(resumeAt * 100) }}% 继续阅读
          </button>
          <button type="button" aria-label="清除这篇文章的阅读记录" @click="dismiss">
            清除
          </button>
        </aside>
      </ReadingSettings>
    </template>
    <template #contentAfter>
      <nav :key="page.path" ref="actions" class="article-actions" aria-label="文章操作">
        <RouteLink to="/article/"><SiteIcon name="back" :size="16" />全部文章</RouteLink>
        <button type="button" :aria-pressed="saved.has(page.path)" @click="toggle(page.path)">
          <SiteIcon name="bookmark" :size="16" />{{ saved.has(page.path) ? '已收藏' : '收藏' }}
        </button>
        <button type="button" @click="copyLink">
          <SiteIcon name="copy" :size="16" />
          <span aria-live="polite">{{ copied ? '已复制' : '复制链接' }}</span>
        </button>
        <a href="/rss.xml" type="application/rss+xml">
          <SiteIcon name="rss" :size="16" />
          RSS 订阅
        </a>
        <label v-if="manualLink">
          请手动复制文章链接
          <input ref="linkField" readonly :value="manualLink" @click="$event.target.select()" />
        </label>
        <span v-if="warning" role="status">{{ warning }}</span>
      </nav>
      <aside v-if="nextArticle" class="up-next" aria-label="接着读">
        <strong>接着读</strong>
        <ArticleCard :article="nextArticle" />
      </aside>
    </template>
  </Layout>
  <div class="reading-progress" role="progressbar" aria-label="阅读进度"
    :aria-valuenow="Math.round(progress * 100)" :style="{ transform: 'scaleX(' + progress + ')' }" />
</template>

<style scoped lang="scss">
.reading-progress {
  position: fixed;
  inset: var(--navbar-height) 0 auto;
  z-index: 174;
  height: 3px;
  background: var(--vp-c-accent-bg);
  transform-origin: left;
  pointer-events: none;

  @media (prefers-reduced-motion: no-preference) {
    transition: top var(--vp-t-transform);
  }
}

.theme-container:is(.hide-navbar, .no-navbar) + .reading-progress { top: 0; }

.resume-reading {
  display: flex;
  width: fit-content;
  margin-inline-end: auto;
  border: 1px solid var(--vp-c-border);
  border-radius: 24px;
  box-shadow: 0 4px 18px #0614341a;
  background: var(--vp-c-bg-elv);

  button {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 6px;
    min-height: 44px;
    min-width: 44px;
    padding: 0 8px 0 16px;
    border: none;
    border-radius: inherit;
    background: none;
    color: var(--vp-c-accent);
    white-space: nowrap;
    cursor: pointer;
    font: inherit;
    font-size: .9rem;
    &:last-child { padding: 0 16px 0 8px; color: var(--vp-c-text-mute); }
    &:hover { color: var(--vp-c-accent); }
    &:focus-visible { outline: 2px solid var(--vp-c-accent); }
  }
}

.article-actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px clamp(10px, 3vw, 24px);
  margin-top: 2.5rem;
  padding-top: 1rem;
  border-top: 1px solid var(--vp-c-border);
  color: var(--vp-c-text-mute);
  font-size: .9rem;

  a, button {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    min-height: 44px;
    padding: 0;
    border: none;
    background: none;
    color: inherit;
    cursor: pointer;
    font: inherit;
    text-decoration: none;
    &:hover { color: var(--vp-c-accent); }
  }
  a:first-child { margin-right: auto; }
  button[aria-pressed=true] { color: var(--vp-c-accent); svg { fill: currentColor; } }
  label { flex-basis: 100%; }
  input {
    box-sizing: border-box;
    width: 100%;
    margin-top: .5rem;
    padding: .65rem;
    border: 1px solid var(--vp-c-border);
    border-radius: 8px;
    background: var(--vp-c-bg-elv);
    color: var(--vp-c-text);
    font-size: 1rem;
  }

  @media (max-width: 460px) {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 2px 10px;
    label, [role=status] { grid-column: 1 / -1; }
  }
}

.up-next {
  display: grid;
  gap: 12px;
  margin-block: 24px;
}

@media print {
  .reading-progress, .article-actions, .resume-reading, .up-next { display: none; }
}
</style>

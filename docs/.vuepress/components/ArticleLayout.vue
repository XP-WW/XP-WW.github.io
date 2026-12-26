<script setup>
import { nextTick, ref, watch } from 'vue'
import { RouteLink } from 'vuepress/client'
import { Layout } from 'vuepress-theme-hope/client'
import SiteIcon from './SiteIcon.vue'

const actions = ref(null)
const progress = ref(0)
const copied = ref(false)
const manualLink = ref('')
const linkField = ref(null)
let timer

// Hope 切换文章时会替换正文。以文末操作条为终点，不计入评论和页脚。
watch(actions, (end, _, cleanup) => {
  progress.value = 0
  copied.value = false
  manualLink.value = ''
  if (!end) return

  function measure() {
    const scroll = Math.max(0, window.scrollY)
    const distance = scroll + end.getBoundingClientRect().top - window.innerHeight
    progress.value = distance > 0 ? Math.min(1, scroll / distance) : 1
  }

  const observer = new ResizeObserver(measure)
  observer.observe(end.closest('main') ?? end.parentElement)
  window.addEventListener('scroll', measure, { passive: true })
  window.addEventListener('resize', measure)
  measure()
  cleanup(() => {
    clearTimeout(timer)
    observer.disconnect()
    window.removeEventListener('scroll', measure)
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
    <template #contentAfter>
      <nav ref="actions" class="article-actions" aria-label="文章操作">
        <RouteLink to="/article/"><SiteIcon name="back" :size="16" />全部文章</RouteLink>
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
      </nav>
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

  @media (max-width: 360px) {
    font-size: .82rem;
    button svg { display: none; }
  }
}

@media print {
  .reading-progress, .article-actions { display: none; }
}
</style>

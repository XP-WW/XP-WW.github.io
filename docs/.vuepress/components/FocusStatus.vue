<script setup>
import { inject, onMounted, onBeforeUnmount, ref, watchEffect } from 'vue'
import { RouteLink, useClientData } from 'vuepress/client'
import { focusKey, phases } from './focusTimer.js'
import SiteIcon from './SiteIcon.vue'

const timer = inject(focusKey)
const { pageData: page, pageHeadTitle } = useClientData()
const hidden = ref(false)
function syncVisibility() {
  hidden.value = document.hidden
}

// 浏览其他标签页时仍能看见进度。回到博客后交还原页面标题。
watchEffect((cleanup) => {
  if (!hidden.value || (!timer.running && timer.left)) return
  const text = timer.running ? timer.clock + ' ' + phases[timer.mode] : phases[timer.mode] + '结束'
  const title = text + ' · ' + pageHeadTitle.value
  document.title = title
  cleanup(() => {
    if (document.title === title) document.title = pageHeadTitle.value
  })
}, { flush: 'post' })
onMounted(() => {
  timer.mount()
  syncVisibility()
  document.addEventListener('visibilitychange', syncVisibility)
})
onBeforeUnmount(() => {
  timer.unmount()
  document.removeEventListener('visibilitychange', syncVisibility)
})
</script>

<template>
  <aside v-if="page.path !== '/focus.html' && (timer.running || timer.left < timer.total)"
    class="focus-status" aria-label="湖畔专注">
    <RouteLink to="/focus.html" title="回到湖畔专注">
      <SiteIcon name="timer" :size="17" />
      {{ phases[timer.mode] }}
      <span v-if="timer.left">{{ timer.clock }}</span>
      <span v-else role="status">已完成</span>
    </RouteLink>
    <button v-if="timer.left" type="button" :aria-label="timer.running ? '暂停计时' : '继续计时'" @click="timer.toggle">
      <SiteIcon :name="timer.running ? 'pause' : 'play'" :size="16" />
    </button>
    <button v-else type="button" aria-label="收起计时" @click="timer.reset()"><SiteIcon name="close" :size="16" /></button>
  </aside>
</template>

<style scoped>
.focus-status, a, button { display: flex; align-items: center; }
.focus-status {
  position: fixed;
  z-index: 100;
  bottom: max(16px, env(safe-area-inset-bottom));
  left: var(--site-inset);
  background: #10274e;
  color: white;
  border: 1px solid #ffffff40;
  border-radius: 24px;
  box-shadow: 0 4px 18px #06143426;
  font-variant-numeric: tabular-nums;
}
a { color: inherit; text-decoration: none; padding: 0 12px 0 16px; gap: 7px; font-size: .86rem; min-height: 42px; }
button { border: 0; color: inherit; background: #ffffff21; padding: 0; border-radius: 50%; width: 36px; height: 36px; justify-content: center; cursor: pointer; margin-right: 3px; }
a:hover, button:hover { color: #ffdb86; }
@media print { .focus-status { display: none; } }
</style>

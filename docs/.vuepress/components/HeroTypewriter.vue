<script setup>
// 首页 Hero 打字机效果
// 做法：读取主题渲染好的标题与标语原文，清空后逐字打回，
// 文字内容始终来自页面本身，改标语无需修改这里。
import { nextTick, onBeforeMount, watch } from 'vue'
import { useRoute } from 'vue-router'

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

// 首次读取后缓存原文，SPA 返回首页重播时用同一份文本
let fullTitle = ''
let fullDesc = ''

async function typeText(el, text, speed) {
  el.classList.add('is-typing')
  for (const ch of text) {
    el.textContent += ch
    await sleep(speed)
  }
  el.classList.remove('is-typing')
}

async function run() {
  if (window.location.pathname !== '/') return

  let titleEl
  let descEl
  // SPA 返回首页时页面可能还没渲染完，轮询等待 Hero 出现
  for (let i = 0; i < 10; i++) {
    titleEl = document.querySelector('.vp-hero-title')
    descEl = document.querySelector('#main-description')
    if (titleEl && descEl && titleEl.textContent.trim()) break
    await sleep(100)
  }
  if (!titleEl || !descEl) return

  if (!fullTitle) fullTitle = titleEl.textContent.trim()
  if (!fullDesc) fullDesc = descEl.textContent.trim()

  // 立即清空，避免完整文字闪现
  titleEl.textContent = ''
  descEl.textContent = ''

  // 尊重系统的「减少动态效果」设置
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    titleEl.textContent = fullTitle
    descEl.textContent = fullDesc
    return
  }

  await typeText(titleEl, fullTitle, 200)
  await sleep(250)
  await typeText(descEl, fullDesc, 85)
}

onBeforeMount(run)

// SPA 内导航回到首页时重播打字效果
const route = useRoute()
watch(
  () => route.path,
  async (path) => {
    if (path === '/') {
      await nextTick()
      await run()
    }
  },
)
</script>

<template></template>

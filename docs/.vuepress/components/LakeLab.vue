<script setup>
import { computed, defineAsyncComponent, onMounted, ref } from 'vue'
import { RouteLink, useRoute } from 'vuepress/client'
import PixelLake from './PixelLake.vue'
import SiteIcon from './SiteIcon.vue'

const SpringStar = defineAsyncComponent(() => import('./SpringStar.vue'))
const CodeRunner = defineAsyncComponent(() => import('./CodeRunner.vue'))
const route = useRoute()
const experiments = [
  { id: 'lake', label: '湖面倒影', icon: 'sun', short: '正弦波', href: '/lab.html',
    tip: '改一行公式，看看风吹过水面的样子。', detail: 'y 是离岸的行数，t 是时间。试试用 Math.sin 或 Math.cos 叠加两道波。' },
  { id: 'star', label: '流星轨迹', icon: 'activity', short: '弹簧动画', href: '/lab.html?demo=star',
    tip: '在星空里移动指针，或轻点想让流星飞去的地方。', detail: '先试「回弹」，再试「平稳」。点「定点测试」观察流星越过目标多远。' },
  { id: 'js', label: '代码沙箱', icon: 'code', short: 'JavaScript', href: '/lab.html?demo=js',
    tip: '点击运行，用字符画一道波。把振幅改成 3 或 10，再看控制台。', detail: '使用 console.log 输出。仅运行同步 JavaScript，无法操作页面或请求网络，超过 2 秒会停止。' },
]
// 静态 HTML 默认为湖面，挂载后再按分享链接切换实验。
const mounted = ref(false)
onMounted(() => { mounted.value = true })
const active = computed(() => {
  if (!mounted.value) return experiments[0]
  return experiments.find(item => item.id === route.query.demo) ?? experiments[0]
})
const example = `const amplitude = 6
const pixels = '▁▂▃▄▅▆▇█'
for (let row = 0; row < 12; row++) {
  let line = ''
  for (let x = 0; x < 24; x++) {
    const wave = amplitude * Math.sin(x / 3 - row / 2)
    const level = Math.round(3.5 + wave / 2)
    line += pixels[Math.max(0, Math.min(level, 7))]
  }
  console.log(line)
}`
</script>

<template>
  <div class="lab">
    <header class="page-heading">
      <h1>湖畔实验室</h1>
      <p>挑一个实验，动手改改它。</p>
    </header>
    <div class="bench">
      <nav aria-label="切换互动实验">
        <RouteLink v-for="demo in experiments" :key="demo.id" :to="demo.href"
          :aria-current="active === demo ? 'page' : null" :class="{ chosen: active === demo }">
          <SiteIcon :name="demo.icon" :size="22" />
          <span>{{ demo.label }}<small>{{ demo.short }}</small></span>
          <SiteIcon name="chevron" :size="16" />
        </RouteLink>
      </nav>
      <div class="experiment">
        <h2>{{ active.label }}</h2>
        <p>{{ active.tip }}</p>
        <PixelLake v-if="active.id === 'lake'" />
        <SpringStar v-else-if="active.id === 'star'" in-lab />
        <CodeRunner v-else id="playground" :code="example" />
        <p class="explain">{{ active.detail }}</p>
        <RouteLink v-if="active.id !== 'js'" class="text-link" to="/tools/pixel.html">
          用自己的照片制作像素画 <SiteIcon name="arrow" :size="16" />
        </RouteLink>
      </div>
    </div>
  </div>
</template>

<style scoped lang="scss">
.lab { max-width: 1180px; margin: auto; }
.bench { display: grid; grid-template-columns: minmax(190px, 21%) minmax(0, 1fr); gap: clamp(22px, 4vw, 60px); }
nav {
  display: grid;
  align-content: start;
  gap: 8px;
  a {
    display: flex;
    align-items: center;
    gap: 14px;
    padding: 17px 16px;
    border-radius: 14px;
    color: var(--vp-c-text-mute);
    font-weight: 620;
    &:hover { background: var(--vp-c-bg-soft); }
    &.chosen { background: var(--vp-c-accent-soft); color: var(--vp-c-accent); }
    svg:last-child { margin-left: auto; visibility: hidden; }
    &.chosen svg { visibility: visible; }
    small { display: block; margin-top: 3px; font-size: .82rem; font-weight: 450; }
  }
}
.experiment {
  p { color: var(--vp-c-text-mute); margin: 8px 0 16px; line-height: 1.7; }
  .explain { font-size: .9rem; }
  :deep(.lake-lab), :deep(.spring-lab), :deep(.runner) { margin: 0 0 16px; box-shadow: var(--panel-shadow); }
}
@media (max-width: 819px) {
  .bench { grid-template-columns: minmax(0, 1fr); gap: 16px; }
  nav {
    grid-template-columns: repeat(3, 1fr);
    gap: 3px;
    a {
      padding: 12px 0;
      justify-content: center;
      gap: 6px;
      font-size: .9rem;
      border-radius: 10px;
      small, svg:last-child { display: none; }
    }
  }
  .experiment h2 { position: absolute; clip-path: inset(50%); }
  .experiment p { margin-top: 0; font-size: .9rem; }
}
@media (max-width: 420px) {
  nav a svg:first-child { width: 16px; }
}
@media (max-width: 359px) { nav a svg { display: none; } }
</style>

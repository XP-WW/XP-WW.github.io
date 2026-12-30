<script setup>
import { computed, defineAsyncComponent, inject, onMounted, ref } from 'vue'
import { RouteLink, useRoute } from 'vuepress/client'
import { badges, cabinKey } from './cabin.js'
import SiteIcon from './SiteIcon.vue'

const StarWall = defineAsyncComponent(() => import('./StarWall.vue'))
const TimePost = defineAsyncComponent(() => import('./TimePost.vue'))
const route = useRoute()
const ready = ref(false)
const cabin = inject(cabinKey)
const tabs = [
  { name: '星光留言墙', icon: 'star', path: '/cabin.html' },
  { name: '时光邮局', icon: 'mail', key: 'mail', path: '/cabin.html?view=mail' },
  { name: '访客成就', icon: 'medal', key: 'badges', path: '/cabin.html?view=badges' },
]
const active = computed(() => ready.value && tabs.find(item => item.key === route.query.view) || tabs[0])
const count = computed(() => Object.keys(cabin.earned).length)
onMounted(() => { ready.value = true })
</script>

<template>
  <div class="cabin">
    <header class="page-heading">
      <h1>湖畔小屋</h1>
      <nav aria-label="湖畔小屋">
        <RouteLink v-for="item in tabs" :key="item.path" :to="item.path" :aria-current="active === item ? 'page' : null">
          <SiteIcon :name="item.icon" :size="18" />{{ item.name }}
        </RouteLink>
      </nav>
    </header>
    <template v-if="ready">
      <TimePost v-if="active.key === 'mail'" />
      <section v-else-if="active.key === 'badges'" class="badges" aria-labelledby="badges-heading">
        <header>
          <h2 id="badges-heading">我的湖畔勋章</h2>
          <strong>{{ count }} / {{ badges.length }}</strong>
          <progress aria-label="已解锁成就" :value="count" :max="badges.length" />
        </header>
        <p>{{ cabin.temporary ? '无法保存到本机，本次解锁仅在当前页面有效。' : '解锁日期保存在本机浏览器。点击勋章可以前往对应的地方。' }}</p>
        <div class="collection">
          <RouteLink v-for="badge in badges" :key="badge.id" :to="badge.path"
            :class="['panel', { earned: cabin.earned[badge.id] }]">
            <i><SiteIcon :name="badge.icon" :size="28" /></i>
            <div>
              <h3>{{ badge.title }}</h3>
              <span>{{ badge.hint }}</span>
              <small v-if="cabin.earned[badge.id]">已解锁 · {{ cabin.earned[badge.id] }}</small>
              <small v-else>未解锁 <SiteIcon name="arrow" :size="14" /></small>
            </div>
          </RouteLink>
        </div>
      </section>
      <StarWall v-else />
    </template>
  </div>
</template>

<style scoped lang="scss">
.cabin {
  max-width: 1240px;
  margin: auto;
  .page-heading, nav, nav a, .badges header { display: flex; align-items: center; gap: 14px; }
  .page-heading { justify-content: space-between; flex-wrap: wrap; }
  nav {
    gap: 4px;
    background: var(--vp-c-bg-soft);
    border-radius: 14px;
    padding: 4px;
    a {
      gap: 8px;
      justify-content: center;
      border-radius: 10px;
      padding: 12px 18px;
      color: var(--vp-c-text-mute);
      font-size: .94rem;
      font-weight: 580;
      &[aria-current=page] { color: var(--vp-c-accent); background: var(--vp-c-bg-elv); box-shadow: 0 1px 8px #02163112; }
      &:hover { color: var(--vp-c-accent); }
    }
  }
  :deep(button) { cursor: pointer; font: inherit; }
  :deep(button:disabled) { cursor: default; opacity: .6; }
  :deep(textarea), :deep(input) {
    padding: 12px;
    font: inherit;
    font-size: 1rem;
    line-height: 1.55;
    border: 1px solid var(--vp-c-border);
    border-radius: 10px;
    background: var(--vp-c-bg-soft);
    color: inherit;
    width: 100%;
    min-width: 0;
    resize: vertical;
    &:focus { outline: 2px solid var(--vp-c-accent); }
  }
  :deep(.quiet) {
    background: none; border: 0; color: var(--vp-c-text-mute); padding: 6px; font-size: .88rem;
    &:hover { color: var(--vp-c-accent); }
  }
  :deep(.note) { margin: 0; font-size: .85rem; line-height: 1.65; color: var(--vp-c-text-mute); }
  :deep(.site-button) { font-weight: 580; font-size: .94rem; }
  :deep([role=alert]) { color: var(--vp-c-red-1, #ca4856); }
}
.badges {
  header {
    flex-wrap: wrap;
    padding: 36px;
    border-radius: 18px;
    color: #fff;
    background: linear-gradient(90deg,#09183cc9, #08163640), url('../assets/starry-sky.png') center 60% / cover;
  }
  progress { flex-basis: 100%; height: 12px; accent-color: #ffd571; }
  p { color: var(--vp-c-text-mute); font-size: .88rem; line-height: 1.65; }
}
.collection {
  display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: var(--card-gap);
  a { color: inherit; padding: 22px; display: flex; gap: 16px; align-items: center; }
  a:hover { border-color: var(--vp-c-accent); }
  span { display: block; margin: 5px 0; line-height: 1.6; font-size: .88rem; color: var(--vp-c-text-mute); }
  small { display: inline-flex; align-items: center; gap: 6px; color: var(--vp-c-text-subtle); }
  i {
    flex: none; display: grid; place-items: center; width: 58px; height: 58px; color: var(--vp-c-text-subtle);
    background: var(--vp-c-bg-soft); border-radius: 50%; border: 3px double var(--vp-c-border);
  }
  .earned i { background: linear-gradient(135deg, #ffe8a2, #ffb65d); color: #7e4222; border-color: #cf813d; box-shadow: 0 4px 12px #de903422; }
  .earned small { color: var(--vp-c-accent); }
}
@media(max-width: 960px) {
  .collection { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}
@media(max-width: 730px) {
  .cabin nav { width: 100%; a { flex: 1; padding: 12px 0; font-size: .87rem; gap: 5px; } }
  .collection { grid-template-columns: minmax(0, 1fr); a { padding: 16px; } }
  .badges header { padding: 24px; }
}
@media(max-width: 390px) {
  .cabin nav a svg { display: none; }
}
</style>

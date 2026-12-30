<script setup>
import { inject, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { RouteLink, useRoute } from 'vuepress/client'
import { badgePrefix, badges, cabinKey, localDay, validDay } from './cabin.js'
import SiteIcon from './SiteIcon.vue'

const cabin = inject(cabinKey)
const route = useRoute()
const latest = ref(null)
let toast, reading

function hydrate() {
  const earned = {}
  try {
    for (const badge of badges) {
      const day = localStorage.getItem(badgePrefix + badge.id)
      if (validDay(day)) earned[badge.id] = day
    }
    cabin.earned = earned
  } catch { cabin.temporary = true }
}

function unlock({ detail }) {
  const badge = badges.find(item => item.id === detail)
  if (!badge || cabin.earned[detail]) return
  const day = localDay()
  cabin.earned[detail] = day
  try { localStorage.setItem(badgePrefix + detail, day) } catch { cabin.temporary = true }
  if (detail === 'hello') return
  latest.value = badge
  clearTimeout(toast)
  toast = setTimeout(() => { latest.value = null }, 3800)
}

function storage(event) {
  if (!event.key || event.key.startsWith(badgePrefix)) hydrate()
}

function checkReading() {
  clearTimeout(reading)
  if (cabin.earned.night || document.hidden || !/^\/(?:updates\.html$|posts\/.+\.html$)/.test(route.path)) return
  const hour = new Date().getHours()
  if (hour >= 22 || hour < 5) reading = setTimeout(() => unlock({ detail: 'night' }), 10000)
}
onMounted(() => {
  hydrate()
  unlock({ detail: 'hello' })
  window.addEventListener('suhe:achievement', unlock)
  window.addEventListener('storage', storage)
  document.addEventListener('visibilitychange', checkReading)
  watch(() => route.path, checkReading, { immediate: true })
})
onBeforeUnmount(() => {
  window.removeEventListener('suhe:achievement', unlock)
  window.removeEventListener('storage', storage)
  document.removeEventListener('visibilitychange', checkReading)
  clearTimeout(toast)
  clearTimeout(reading)
})
</script>

<template>
  <div aria-live="polite">
    <RouteLink v-if="latest && route.path !== '/focus.html'" class="badge-toast" to="/cabin.html?view=badges"
      @click="latest = null">
      <SiteIcon :name="latest.icon" :size="19" />已解锁 · {{ latest.title }}
      <SiteIcon name="chevron" :size="15" />
    </RouteLink>
  </div>
</template>

<style scoped>
.badge-toast {
  position: fixed;
  top: calc(var(--navbar-height) + 12px);
  right: var(--site-inset);
  display: flex;
  align-items: center;
  gap: 9px;
  border: 1px solid #fff3;
  background: #152957;
  color: #fff;
  text-decoration: none;
  z-index: 120;
  padding: 12px 15px;
  border-radius: 24px;
  box-shadow: 0 5px 20px #04163333;
  font-size: .9rem;
  font-weight: 570;
}
.badge-toast svg:first-child { color: #ffcf71; }
</style>

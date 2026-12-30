<script setup>
import { computed, defineAsyncComponent, inject, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter, withoutScrollRestoration } from 'vuepress/client'
import { focusKey } from './focusTimer.js'
import { historyPrefix } from './focusHistory.js'
import SiteIcon from './SiteIcon.vue'

const FocusForest = defineAsyncComponent(() => import('./FocusForest.vue'))
const router = useRouter()
const route = useRoute()
const forest = ref(false)
const timer = inject(focusKey)
const panel = ref(null)
const closeButton = ref(null)
const cancelButton = ref(null)
const confirming = ref(false)
const report = ref(null)
const today = computed(() => report.value.days.at(-1))
const total = computed(() => report.value.days.reduce((sum, day) => ({
  rounds: sum.rounds + day.rounds, minutes: sum.minutes + day.minutes,
}), { rounds: 0, minutes: 0 }))
const peak = computed(() => Math.max(1, ...report.value.days.map(day => day.minutes)))
let midnight

function refresh() {
  if (!panel.value?.open) return
  report.value = timer.history.read()
  if (!report.value.trees.length) confirming.value = false
  clearTimeout(midnight)
  const next = new Date()
  next.setHours(24, 0, 0, 0)
  midnight = setTimeout(refresh, Math.max(100, next.getTime() - Date.now()))
}

function onStorage(event) {
  if (!event.key || event.key.startsWith(historyPrefix)) refresh()
}

function open(view) {
  forest.value = view === 'forest'
  confirming.value = false
  if (panel.value.open) return
  panel.value.showModal()
  refresh()
  window.addEventListener('storage', onStorage)
  document.addEventListener('visibilitychange', refresh)
}

function closed() {
  cleanup()
  if (route.path === '/focus.html' && route.query.forest === '1') {
    router.replace(withoutScrollRestoration({
      path: route.path, query: { ...route.query, forest: undefined }, hash: route.hash,
    }))
  }
}

function cleanup() {
  clearTimeout(midnight)
  confirming.value = false
  window.removeEventListener('storage', onStorage)
  document.removeEventListener('visibilitychange', refresh)
}

async function confirmClear(value) {
  confirming.value = value
  await nextTick()
  if (value) cancelButton.value?.focus()
  else closeButton.value?.focus()
}

function clear() {
  timer.history.clear()
  refresh()
  confirmClear(false)
}

onMounted(() => watch(() => route.query.forest, value => {
  if (value === '1') open('forest')
  else if (panel.value.open) panel.value.close()
}, { immediate: true }))
watch(() => timer.rounds, refresh)
onBeforeUnmount(cleanup)
defineExpose({ open })
</script>

<template>
  <dialog ref="panel" class="history-window" aria-label="专注记录" @click.self="panel.close()" @close="closed">
    <div class="body">
      <div class="top">
        <div role="group" class="tabs" aria-label="专注记录视图">
          <button type="button" :aria-pressed="!forest" @click="forest = false; confirming = false">近 7 天</button>
          <button type="button" :aria-pressed="forest" @click="forest = true; confirming = false">专注森林</button>
        </div>
        <button ref="closeButton" type="button" autofocus aria-label="关闭专注记录" @click="panel.close()"><SiteIcon name="close" /></button>
      </div>
      <FocusForest v-if="report && forest" :trees="report.trees" />
      <template v-else-if="report">
        <div class="totals" role="status">
          <div v-for="(item, i) in [today, total]" :key="i">
            <span>{{ i ? '近 7 天' : '今天' }} · {{ item.rounds }} 轮</span>
            <div><strong>{{ item.minutes }}</strong> 分钟</div>
          </div>
        </div>
        <ol aria-label="每日专注分钟数">
          <li v-for="day in report.days" :key="day.date" :class="{ today: day === today }"
            :title="day.date + ' · ' + day.rounds + ' 轮 · ' + day.minutes + ' 分钟'">
            <span class="sr-only">{{ day.date }}，{{ day.rounds }} 轮，{{ day.minutes }} 分钟</span>
            <div class="bar" aria-hidden="true">
              <div :style="{ height: (day.minutes / peak * 100) + '%' }"><span>{{ day.minutes }}</span></div>
            </div>
            <span aria-hidden="true">{{ day === today ? '今天' : day.date.slice(5).replace('-', '/') }}</span>
          </li>
        </ol>
        <p v-if="!total.rounds">完成一轮专注，就能在湖畔种下一棵树。</p>
        <p>按计时结束的本地日期统计，休息和提前重置不计入。</p>
      </template>
      <template v-if="report">
        <p>{{ report.persistent ? '记录和森林仅保存在本浏览器，直到你清除为止。' : '本地存储不可用，新记录仅在本页保留。' }}</p>
        <div v-if="confirming" class="confirmation">
          <p role="alert">清除全部 {{ report.trees.length }} 条专注记录和森林里的树？清除后无法恢复，当前计时和轮次不受影响。</p>
          <div class="buttons">
            <button ref="cancelButton" type="button" @click="confirmClear(false)">取消</button>
            <button type="button" class="danger" @click="clear">确认清除</button>
          </div>
        </div>
        <button v-else-if="report.trees.length" type="button" class="clear" @click="confirmClear(true)">清除记录和森林</button>
      </template>
    </div>
  </dialog>
</template>

<style scoped lang="scss">
dialog.history-window {
  padding: 0;
  width: min(510px, 92%);
  max-width: none;
  max-height: 92dvh;
  border: 0;
  border-radius: 22px;
  color: var(--vp-c-text);
  background: var(--vp-c-bg-elv);
  font-variant-numeric: tabular-nums;
  &::backdrop { background: #07132b99; }
}
.body { padding: 16px clamp(14px, 5vw, 24px) 20px; }
.top, .buttons, button { display: flex; align-items: center; }
.top { justify-content: space-between; }
.tabs {
  display: flex;
  background: var(--vp-c-bg-soft);
  border-radius: 22px;
  padding: 3px;
  button { padding: 0 14px; font-weight: 600; }
  [aria-pressed=true] { color: var(--vp-c-accent-text); background: var(--vp-c-accent-bg); }
}
button {
  font: inherit;
  font-size: .9rem;
  color: inherit;
  cursor: pointer;
  min-height: 40px;
  min-width: 40px;
  border: 0;
  border-radius: 22px;
  background: transparent;
  justify-content: center;
  &:hover { background: var(--vp-c-bg-soft); }
  &:focus-visible { outline: 2px solid var(--vp-c-accent); }
}
.totals {
  margin: 16px 0 10px;
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 12px;
  color: var(--vp-c-text-mute);
  font-size: .87rem;
  strong { font-size: clamp(1.45rem, 6vw, 1.9rem); font-weight: 650; color: var(--vp-c-text); }
  > div:first-child strong { color: var(--vp-c-accent); }
}
ol {
  display: grid;
  grid-template-columns: repeat(7, minmax(0, 1fr));
  margin: 0 0 20px;
  padding: 0;
  list-style: none;
  text-align: center;
  font-size: clamp(.67rem, 2.8vw, .77rem);
  color: var(--vp-c-text-mute);
}
.bar {
  position: relative;
  height: 84px;
  margin: 25px 0 8px;
  border-bottom: 1px solid var(--vp-c-border);
  div {
    position: absolute;
    bottom: 0;
    left: 25%;
    width: 50%;
    border-radius: 4px 4px 0 0;
    background: color-mix(in srgb, var(--vp-c-accent) 56%, transparent);
  }
  span { position: absolute; bottom: calc(100% + 4px); left: 50%; transform: translateX(-50%); }
}
.today {
  color: var(--vp-c-accent);
  font-weight: 650;
  .bar div { background: currentColor; }
}
p { color: var(--vp-c-text-mute); font-size: .84rem; margin: .25rem 0; line-height: 1.6; }
.clear { margin: 10px 0 0 auto; color: var(--vp-c-text-mute); padding: 0 12px; }
.confirmation { border-top: 1px solid var(--vp-c-border); margin-top: 12px; padding-top: 8px; }
.buttons {
  justify-content: flex-end;
  gap: 10px;
  margin-top: 10px;
  button { padding: 0 18px; background: var(--vp-c-bg-soft); }
  .danger { background: #ba3346; color: white; }
}
.sr-only { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
</style>

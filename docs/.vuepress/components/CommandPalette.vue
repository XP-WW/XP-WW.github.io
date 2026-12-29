<script setup>
import { computed, h, inject, nextTick, onBeforeUnmount, onMounted, ref, shallowRef, watch } from 'vue'
import { useLang, useRoute, useRouteLocale, useRouter } from 'vuepress/client'
import { useDarkMode } from 'vuepress-theme-hope/client'
import { useArticles } from 'vuepress-theme-hope/blog'
import {
  cancelWorkerIdleTermination, defaultQuerySplitter, getResultPath, getSearchWorker,
  scheduleWorkerIdleTermination, useQueryHistory,
} from '@vuepress/plugin-slimsearch/client'
import { focusKey, phases } from './focusTimer.js'
import { findCommands, mergeResults } from './commands.js'
import SiteIcon from './SiteIcon.vue'

const route = useRoute()
const router = useRouter()
const locale = useRouteLocale()
const lang = useLang()
const timer = inject(focusKey)
const { status, isDarkMode } = useDarkMode()
const articles = useArticles()
const { queryHistories, addQueryHistory, removeQueryHistory } = useQueryHistory()

const dialog = ref(null)
const field = ref(null)
const list = ref(null)
const showing = ref(false)
const query = ref('')
const group = ref('全部')
const selected = ref(0)
const fullText = shallowRef([])
const pending = ref(false)
const unavailable = ref(false)
const groups = ['全部', '指令', '工具', '城市', '文章', '页面']

const actions = computed(() => {
  const paused = timer.left > 0 && timer.left < timer.total && !timer.running
  const phase = phases[timer.mode]
  return [
    {
      group: '指令', icon: 'timer', action: 'start', keywords: '启动 湖畔 专注 番茄钟 计时 focus',
      title: timer.running ? '返回' + phase : paused ? '继续' + phase : '开始专注',
      detail: timer.running || paused ? timer.clock : timer.minutes[0] + ' 分钟',
    },
    {
      group: '指令', icon: isDarkMode.value ? 'sun' : 'moon', action: 'theme',
      title: isDarkMode.value ? '切换到浅色模式' : '切换到深色模式',
      keywords: '切换主题 切换明暗 切换日夜 外观 黑夜 白天 夜间 亮色 暗色 dark light',
    },
  ]
})
const items = computed(() => {
  if (!showing.value) return []
  const local = findCommands(query.value, group.value, actions.value, articles.value.items)
  return mergeResults(local, fullText.value, getResultPath, group.value)
})

// 全文摘要有时比窄屏宽得多，先把匹配处移进可见范围。用户输入始终作为纯文本渲染。
function SearchText({ text, snippet }) {
  const keyword = query.value.trim().toLowerCase()
  const at = text.toLowerCase().indexOf(keyword)
  if (!keyword || at < 0) return text
  const before = snippet && at > 10 ? '…' + text.slice(at - 5, at) : text.slice(0, at)
  return [before, h('mark', text.slice(at, at + keyword.length)), text.slice(at + keyword.length)]
}

// 索引交给原有 SlimSearch Worker。只在需要正文时请求，过期结果不得顶掉新查询。
watch([query, group, showing], ([raw, category, open], _, cleanup) => {
  selected.value = 0
  if (list.value) list.value.scrollTop = 0
  fullText.value = []
  unavailable.value = false
  pending.value = false
  if (!open || !raw.trim() || !['全部', '文章'].includes(category)) return
  const text = defaultQuerySplitter(raw, lang.value).join(' ').trim()
  if (!text) return
  pending.value = true
  let stale = false
  const delay = setTimeout(async () => {
    try {
      const matches = await getSearchWorker().search(text, locale.value)
      if (!stale) fullText.value = matches
    } catch {
      if (!stale) unavailable.value = true
    } finally {
      if (!stale) pending.value = false
    }
  }, 140)
  cleanup(() => { stale = true; clearTimeout(delay) })
})

function resize() {
  // 移动端软键盘弹出后，限制整个对话框的高度，滚动只发生在结果列表中。
  const viewport = window.visualViewport
  if (viewport) dialog.value.style.setProperty('--available', viewport.height + 'px')
}

function open() {
  if (dialog.value.open || document.querySelector('dialog[open]')) return
  cancelWorkerIdleTermination()
  query.value = ''
  group.value = '全部'
  showing.value = true
  resize()
  window.visualViewport?.addEventListener('resize', resize)
  dialog.value.showModal()
  field.value.focus()
}

function closed() {
  showing.value = false
  window.visualViewport?.removeEventListener('resize', resize)
  scheduleWorkerIdleTermination()
}

function shortcut(event) {
  if (event.defaultPrevented || event.isComposing || event.altKey || event.shiftKey ||
    !(event.metaKey || event.ctrlKey) || !['k', '/'].includes(event.key.toLowerCase())) return
  event.preventDefault()
  if (event.repeat) return
  if (dialog.value.open) dialog.value.close()
  else open()
}

async function choose(item) {
  if (!item) return
  dialog.value.close()
  const text = query.value.trim()
  if (item.path && text && text.length <= 60) addQueryHistory(text)
  if (item.action === 'theme') {
    status.value = isDarkMode.value ? 'light' : 'dark'
    return
  }
  if (item.action === 'start') {
    if (!timer.running) {
      if (!timer.left || timer.left === timer.total) timer.reset(0)
      timer.toggle()
    }
    return router.push('/focus.html')
  }
  const samePage = route.path === item.path.split('?')[0]
  await router.push(item.path)
  // 站内切换选区通常保持滚动位置，但从时间线搜索城市时应回到地图。
  if (samePage && !item.path.includes('#')) window.scrollTo({ top: 0, behavior: 'instant' })
}

function navigate(event) {
  if (event.isComposing || event.keyCode === 229 || !items.value.length) return
  if (event.key === 'Enter') {
    event.preventDefault()
    choose(items.value[selected.value])
  } else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
    event.preventDefault()
    const count = items.value.length
    selected.value = (selected.value + count + (event.key === 'ArrowDown' ? 1 : -1)) % count
    nextTick(() => list.value?.querySelector('[aria-selected=true]')?.scrollIntoView({ block: 'nearest' }))
  }
}

function search(text) {
  query.value = text
  field.value.focus()
}

onMounted(() => {
  window.addEventListener('suhe:commands', open)
  window.addEventListener('keydown', shortcut)
})
onBeforeUnmount(() => {
  window.removeEventListener('suhe:commands', open)
  window.removeEventListener('keydown', shortcut)
  if (showing.value) closed()
})
watch(() => route.fullPath, () => dialog.value?.close())
</script>

<template>
  <dialog ref="dialog" class="commands" aria-label="搜索与快捷指令" @close="closed"
    @click.self="dialog.close()">
    <section>
      <header>
        <SiteIcon name="search" :size="22" />
        <input ref="field" v-model="query" autofocus autocomplete="off" autocapitalize="off"
          spellcheck="false" enterkeyhint="go" role="combobox" aria-autocomplete="list"
          aria-label="搜索与快捷指令" aria-controls="command-results" :aria-expanded="showing"
          :aria-activedescendant="items.length ? 'command-' + selected : undefined"
          placeholder="搜文章、工具、城市或指令" @keydown="navigate" />
        <button v-if="query" type="button" @click="search('')">清空</button>
        <button type="button" class="close" aria-label="关闭搜索" @click="dialog.close()">
          <SiteIcon name="close" :size="18" />
        </button>
      </header>
      <div class="filters" role="group" aria-label="筛选搜索结果">
        <button v-for="name of groups" :key="name" type="button" :aria-pressed="group === name"
          @click="group = name; field.focus()">{{ name }}</button>
      </div>
      <div v-if="showing && !query && group === '全部' && queryHistories.length" class="queries">
        <span>最近搜索</span>
        <span v-for="(text, i) in queryHistories" :key="text">
          <button type="button" @click="search(text)">{{ text }}</button>
          <button type="button" :aria-label="'删除搜索记录 ' + text" @click="removeQueryHistory(i)">
            <SiteIcon name="close" :size="13" />
          </button>
        </span>
      </div>
      <div ref="list" class="results">
        <div id="command-results" role="listbox" aria-label="搜索结果">
          <div v-for="(item, i) in items" :id="'command-' + i" :key="item.action || item.path"
            role="option" :aria-selected="i === selected"
            @mousemove="selected = i" @mousedown.prevent @click="choose(item)">
            <i><SiteIcon :name="item.icon" :size="18" /></i>
            <div>
              <strong><SearchText :text="item.title" /></strong>
              <small v-if="item.detail"><SearchText :text="item.detail" :snippet="true" /></small>
            </div>
            <span>{{ item.group }}</span>
            <SiteIcon :name="item.action === 'start' && !timer.running ? 'play' : 'arrow'" :size="15" />
          </div>
        </div>
        <p v-if="!items.length || unavailable" role="status">
          <template v-if="unavailable">全文搜索暂时不可用，仍可按标题查找。</template>
          <template v-else-if="pending">正在搜索正文…</template>
          <template v-else-if="group === '文章' && !articles.items.length">暂时还没有发布文章。</template>
          <template v-else>没有找到匹配项，试试其他关键词或分类。</template>
        </p>
      </div>
      <footer>
        <span aria-live="polite">{{ pending ? '搜索正文中…' : items.length + ' 项结果' }}</span>
        <span><kbd>↑</kbd><kbd>↓</kbd>选择</span>
        <span><kbd>↵</kbd>打开</span>
        <span><kbd>Esc</kbd>关闭</span>
      </footer>
    </section>
  </dialog>
</template>

<style scoped lang="scss">
:global(html:has(dialog.commands[open])) { overflow: hidden; }
.commands {
  --available: 100dvh;
  --edge: min(12vh, 88px);
  position: fixed;
  width: min(610px, calc(100% - 32px));
  max-width: none;
  max-height: none;
  padding: 0;
  margin: var(--edge) auto 0;
  border: 1px solid var(--vp-c-border);
  border-radius: 20px;
  color: var(--vp-c-text);
  background: var(--vp-c-bg-elv);
  box-shadow: 0 18px 86px #04153742;
  overflow: hidden;
  &::backdrop { background: #08163278; backdrop-filter: blur(5px); }
}
section {
  display: flex;
  flex-direction: column;
  max-height: min(570px, calc(var(--available) - var(--edge) - 20px));
}
button, input {
  font: inherit;
  color: inherit;
  border: none;
  background: transparent;
  padding: 0;
}
button { cursor: pointer; border-radius: 7px; }
button:hover { color: var(--vp-c-accent); background: var(--vp-c-accent-soft); }
header, footer, .filters, .queries, .queries span, [role=option] {
  display: flex;
  align-items: center;
}
header {
  color: var(--vp-c-text-mute);
  padding: 12px 16px 12px 21px;
  border-bottom: 1px solid var(--vp-c-border);
  gap: 10px;
  &:focus-within > svg { color: var(--vp-c-accent); }
  input {
    flex: 1;
    min-width: 0;
    color: var(--vp-c-text);
    font-size: 1.04rem;
    line-height: 36px;
    outline: none;
  }
  button { padding: 8px 6px; font-size: .84rem; }
  .close { display: grid; padding: 8px; background: var(--vp-c-bg-soft); border-radius: 50%; }
}
.filters, .queries {
  flex-shrink: 0;
  gap: 6px;
  overflow-x: auto;
  padding: 12px 14px 5px;
  font-size: .86rem;
  white-space: nowrap;
  color: var(--vp-c-text-mute);
  button { padding: 7px 12px; }
}
.filters button[aria-pressed=true] {
  color: var(--vp-c-accent-text);
  background: var(--vp-c-accent-bg);
}
.queries {
  padding: 4px 16px;
  font-size: .79rem;
  span:not(:first-child) { background: var(--vp-c-bg-soft); border-radius: 7px; }
  button { padding: 6px; max-width: 8rem; text-overflow: ellipsis; overflow: hidden; }
  button:last-child { display: grid; }
}
.results {
  overscroll-behavior: contain;
  overflow-y: auto;
  padding: 5px 12px 12px;
  p { text-align: center; padding: 24px 0; font-size: .9rem; color: var(--vp-c-text-mute); }
}
[role=option] {
  gap: 13px;
  padding: 10px 14px;
  border-radius: 12px;
  cursor: pointer;
  i {
    display: grid;
    flex: none;
    place-items: center;
    background: var(--vp-c-bg-soft);
    color: var(--vp-c-text-mute);
    width: 34px;
    height: 34px;
    border-radius: 10px;
  }
  div { min-width: 0; flex: 1; }
  strong, small { display: block; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  strong { font-size: .94rem; line-height: 1.5; font-weight: 550; }
  small, span { color: var(--vp-c-text-mute); font-size: .8rem; }
  :deep(mark) { background: transparent; color: var(--vp-c-accent); font-weight: 650; }
  > svg { visibility: hidden; }
  &[aria-selected=true] {
    background: var(--vp-c-accent-soft);
    i { color: var(--vp-c-accent-text); background: var(--vp-c-accent-bg); }
    > svg { visibility: visible; color: var(--vp-c-accent); }
  }
}
footer {
  color: var(--vp-c-text-mute);
  padding: 12px 20px;
  border-top: 1px solid var(--vp-c-border);
  gap: 18px;
  font-size: .78rem;
  span:first-child { flex: 1; }
  kbd { margin-right: 4px; font: inherit; padding: 1px 6px; background: var(--vp-c-bg-soft); border-radius: 4px; }
}
@media (max-width: 640px), (max-height: 540px) {
  .commands { --edge: max(12px, env(safe-area-inset-top)); width: calc(100% - 20px); }
  header { padding: 8px 10px 8px 14px; gap: 7px; }
  header input { font-size: 16px; }
  .filters, .queries { padding: 6px 10px; gap: 4px; }
  .filters button { padding: 7px clamp(6px, 2vw, 9px); }
  .results { padding: 0 6px 6px; }
  [role=option] { gap: 9px; padding: 10px; }
  footer { display: none; }
}
</style>

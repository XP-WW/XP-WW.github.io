<script setup>
import { computed, defineAsyncComponent, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { award, createNote, loadNotes, localDay, publicDraft, publicStars, starPrefix, starQuery } from './cabin.js'
import SiteIcon from './SiteIcon.vue'

const CatchStars = defineAsyncComponent(() => import('./CatchStars.vue'))
const message = ref('')
const publish = ref(false)
const locals = ref([])
const visitors = ref([])
const warning = ref('')
const offline = ref(false)
const loading = ref(false)
const selected = ref('')
const page = ref(0)
const removing = ref(false)
const taps = ref(0)
const game = ref(false)
const moon = ref(null)
const positions = [[18,32], [54,22], [78,50], [35,48], [62,62], [11,58], [39,15], [90,29]]
const stars = computed(() => [...locals.value, ...visitors.value])
const pages = computed(() => Math.max(1, Math.ceil(stars.value.length / positions.length)))
const group = computed(() => stars.value.slice(page.value * positions.length, (page.value + 1) * positions.length))
const current = computed(() => group.value.find(item => item.key === selected.value) ?? group.value[0])
let controller

watch(current, () => { removing.value = false })
watch(pages, value => { page.value = Math.min(page.value, value - 1) })

function loadLocal() {
  try {
    locals.value = loadNotes(localStorage, starPrefix).map(({ key, text, date }) => ({ key, text, date, author: '本机留言' }))
  } catch { warning.value = '当前浏览器无法读取本机星星。' }
}
function sync(event) {
  if (!event.key || event.key.startsWith(starPrefix)) loadLocal()
}
async function refresh() {
  if (loading.value) return
  controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), 8500)
  loading.value = true
  try {
    const response = await fetch(starQuery, {
      signal: controller.signal, credentials: 'omit', referrerPolicy: 'no-referrer',
    })
    if (!response.ok) throw new Error()
    visitors.value = publicStars(await response.json())
    offline.value = false
  } catch { offline.value = true }
  finally { clearTimeout(timeout); loading.value = false }
}
function add() {
  if (publish.value || !message.value.trim()) return
  warning.value = ''
  const key = starPrefix + Date.now() + '-' + Math.random().toString(36).slice(2)
  try {
    localStorage.setItem(key, JSON.stringify({ text: createNote(message.value, 140), date: localDay() }))
  } catch { warning.value = '写入失败，请检查本机存储设置。'; return }
  message.value = ''
  page.value = 0
  selected.value = key
  loadLocal()
  award('star')
}

function remove() {
  if (!current.value?.key.startsWith(starPrefix)) return
  try { localStorage.removeItem(current.value.key) }
  catch { warning.value = '无法移除，请检查本机存储设置。'; return }
  removing.value = false
  loadLocal()
}

function knock() {
  if (++taps.value === 3) {
    taps.value = 0
    game.value = true
  }
}
async function leaveGame() {
  game.value = false
  await nextTick()
  moon.value?.focus({ preventScroll: true })
}
onMounted(() => {
  loadLocal()
  refresh()
  window.addEventListener('storage', sync)
})
onBeforeUnmount(() => {
  controller?.abort()
  window.removeEventListener('storage', sync)
})
</script>

<template>
  <div class="wall">
    <div>
      <div class="sky">
        <button ref="moon" type="button" class="moon" :aria-label="'敲敲月亮，已敲 ' + taps + ' 次'" title="敲敲月亮" @click="knock">
          <svg viewBox="0 0 48 48" aria-hidden="true"><path fill="#ffe99c" d="M26 4H16v3H10v4H7v5H4v16h3v5h4v4h6v3h15v-3h6v-4h4v-6h-6v3H24v-3h-5v-5h-3V15h3v-5h7Z" /></svg>
          <span v-if="taps" aria-live="polite">{{ taps === 1 ? '咚…' : '再敲一下' }}</span>
        </button>
        <button v-for="(star, i) in group" :key="star.key" type="button" class="star" :class="{ visitor: star.url }"
          :aria-label="'阅读' + star.author + '的星星 ' + (i+1)" :aria-pressed="star.key === current?.key"
          :style="{ left: positions[i][0]+'%', top: positions[i][1]+'%' }" @click="selected = star.key">
          <svg viewBox="0 0 26 26" aria-hidden="true">
            <path fill="currentColor" d="M12 0h2v6h2v4h4v2h6v2h-6v2h-4v4h-2v6h-2v-6h-2v-4H6v-2H0v-2h6v-2h4V6h2Z" />
            <path fill="white" d="M11 11h4v4h-4z"/>
          </svg>
        </button>
        <div class="caption">
          <h2>星光留言墙</h2>
          <span v-if="stars.length">选一颗星，读读它的留言</span>
          <span v-else>写一句话，点亮第一颗星</span>
        </div>
      </div>
      <div class="info">
        <span class="note" role="status">本机 {{ locals.length }} 颗 · {{ loading ? '正在读取公开留言…' : offline ? '公开留言暂时无法刷新' : '公开 ' + visitors.length + ' 颗' }}</span>
        <button type="button" class="quiet" :disabled="loading" @click="refresh">刷新</button>
        <div v-if="pages > 1" class="pager">
          <button type="button" class="quiet" aria-label="上一片星空" :disabled="!page" @click="page--"><SiteIcon name="back" /></button>
          {{ page + 1 }} / {{ pages }}
          <button type="button" class="quiet" aria-label="下一片星空" :disabled="page + 1 === pages" @click="page++"><SiteIcon name="arrow" /></button>
        </div>
      </div>
      <article v-if="current" class="panel" aria-live="polite">
        <div class="meta">
          <SiteIcon name="star" :size="18" />
          <a v-if="current.url" :href="current.url" target="_blank" rel="noopener noreferrer">@{{ current.author }} ↗</a>
          <strong v-else>{{ current.author }}</strong>
          <time :datetime="current.date">{{ current.date }}</time>
        </div>
        <p>{{ current.text }}</p>
        <div v-if="!current.url" class="remove">
          <template v-if="removing">
            <span>永久移除这颗星？</span>
            <button type="button" class="quiet" @click="removing = false">取消</button>
            <button type="button" class="quiet" @click="remove">确认删除</button>
          </template>
          <button v-else type="button" class="quiet" @click="removing = true">移除本机留言</button>
        </div>
      </article>
    </div>
    <form class="panel" @submit.prevent="add">
      <h2 class="section-title"><SiteIcon name="spark" />留下一颗星</h2>
      <label>写给湖边的话<span>{{ message.length }} / 140</span>
        <textarea v-model="message" maxlength="140" required rows="5" placeholder="今天有什么值得记住的小事？" />
      </label>
      <div class="modes" role="group" aria-label="留言可见范围">
        <button type="button" :aria-pressed="!publish" @click="publish = false">仅本机</button>
        <button type="button" :aria-pressed="publish" @click="publish = true">公开留言</button>
      </div>
      <template v-if="publish">
        <p class="note">下一步会把文字带到 GitHub，登录并提交 Issue 后公开显示账号和内容。保留预填标题，等待索引后刷新查看。请勿填写隐私信息。</p>
        <a v-if="message.trim()" class="site-button primary" :href="publicDraft(message)" target="_blank" rel="noopener noreferrer">
          去 GitHub 确认发布 <SiteIcon name="external" :size="16" />
        </a>
        <button v-else type="button" class="site-button" disabled>去 GitHub 确认发布</button>
      </template>
      <template v-else>
        <p class="note">只有当前浏览器能看到这颗星，清除网站数据后会消失。公开留言显示为蓝色星星。</p>
        <button type="submit" class="site-button primary" :disabled="!message.trim()">点亮本机星星</button>
      </template>
      <p v-if="warning" class="note" role="alert">{{ warning }}</p>
    </form>
    <CatchStars v-if="game" @close="leaveGame" />
  </div>
</template>

<style scoped lang="scss">
.wall {
  display: grid; grid-template-columns: minmax(0, 1fr) minmax(310px, 32%); gap: var(--column-gap);
  align-items: start;
}
.sky {
  position: relative;
  width: 100%;
  min-width: 0;
  background: linear-gradient(transparent 54%, #07163ac9), #081937 url('../assets/starry-sky.png') center / cover;
  isolation: isolate;
  aspect-ratio: 2;
  min-height: 310px;
  border-radius: 18px;
  color: white;
  button { background: transparent; padding: 0; border: 0; color: inherit; }
  button:focus-visible { outline: 2px solid white; }
}
.caption { position: absolute; bottom: 7%; left: 5%; line-height: 1.7; text-shadow: 0 1px 6px #061430; }
.caption span { font-size: .92rem; }
.sky .star, .sky .moon {
  display: grid; place-items: center; position: absolute; width: 46px; height: 46px;
  transform: translate(-50%,-50%); color: #ffe18a; border-radius: 50%;
  svg { width: 25px; filter: drop-shadow(0 0 7px currentColor); transition: transform .2s; }
  &:hover svg { transform: scale(1.22); }
  &.visitor { color: #6deafa; }
  &[aria-pressed=true] { box-shadow: inset 0 0 0 1px #fff8, 0 0 20px #ffc45266; }
}
.sky .moon {
  top: 15%; left: 75%;
  svg { width: 44px; }
  span { position: absolute; top: 102%; white-space: nowrap; color: white; font-size: .82rem; }
}
.panel { padding: clamp(16px, 2.2vw, 26px); min-width: 0; }
form { display: grid; gap: 17px; }
label { font-size: .92rem; span { float: right; color: var(--vp-c-text-subtle); } textarea { margin-top: 10px; display: block; } }
.modes {
  display: grid; grid-template-columns: 1fr 1fr; border-radius: 12px; background: var(--vp-c-bg-soft); padding: 4px;
  button { background: none; border: 0; padding: 10px 0; font-size: .9rem; color: var(--vp-c-text-mute); border-radius: 9px; }
  button[aria-pressed=true] { color: var(--vp-c-accent); background: var(--vp-c-bg-elv); box-shadow: var(--panel-shadow); }
}
.info, .meta, .pager, .remove { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
.info { margin: 8px 0; }
.pager { margin-left: auto; font-size: .85rem; }
.pager button { display: grid; }
.meta svg { color: var(--vp-c-accent); }
time { color: var(--vp-c-text-subtle); font-size: .85rem; margin-left: auto; }
article p { white-space: pre-wrap; line-height: 1.75; margin: 12px 0 0; overflow-wrap: anywhere; }
.remove { justify-content: flex-end; margin-top: 8px; font-size: .85rem; }
@media(max-width: 810px) {
  .wall { grid-template-columns: minmax(0, 1fr); gap: 10px; }
  .sky { min-height: 260px; }
  .caption span { font-size: .8rem; }
}
</style>

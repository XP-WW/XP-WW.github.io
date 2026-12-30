<script setup>
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { award, createLetter, letterPrefix, loadNotes, localDay } from './cabin.js'
import SiteIcon from './SiteIcon.vue'

const title = ref('')
const text = ref('')
const today = ref(localDay())
const delivery = ref(localDay(new Date(), 30))
const letters = ref([])
const active = ref('')
const removing = ref('')
const feedback = ref('')
const warning = ref('')
const due = computed(() => letters.value.filter(letter => !letter.read && letter.delivery <= today.value).length)
let midnight

function refresh() {
  clearTimeout(midnight)
  const now = new Date()
  today.value = localDay(now)
  midnight = setTimeout(refresh, new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1) - now + 100)
  try {
    letters.value = loadNotes(localStorage, letterPrefix)
      .sort((a, b) => a.delivery.localeCompare(b.delivery))
  } catch { warning.value = '无法读取本机信箱，请检查浏览器存储设置。' }
}

function save() {
  warning.value = feedback.value = ''
  let letter
  try { letter = createLetter(title.value, text.value, delivery.value, localDay()) }
  catch (error) { warning.value = error.message; return }
  try {
    localStorage.setItem(letterPrefix + Date.now() + '-' + Math.random().toString(36).slice(2), JSON.stringify(letter))
  } catch {
    warning.value = '保存失败，请检查本机存储空间或复制信件后再试。'
    return
  }
  feedback.value = '已封存，' + letter.delivery + ' 可在此拆信。'
  title.value = text.value = ''
  refresh()
  award('letter')
}

function read(letter) {
  if (letter.delivery > localDay()) return
  active.value = active.value === letter.key ? '' : letter.key
  if (letter.read || !active.value) return
  try {
    const stored = localStorage.getItem(letter.key)
    if (!stored) return refresh()
    localStorage.setItem(letter.key, JSON.stringify({ ...JSON.parse(stored), read: true }))
    refresh()
  } catch { warning.value = '无法保存已读状态。' }
}

function remove(key) {
  try {
    localStorage.removeItem(key)
    if (active.value === key) active.value = ''
    removing.value = feedback.value = ''
    refresh()
  } catch { warning.value = '无法删除，请检查浏览器存储设置。' }
}
function sync(event) {
  if (!event.key || event.key.startsWith(letterPrefix)) refresh()
}
onMounted(() => {
  refresh()
  window.addEventListener('storage', sync)
  document.addEventListener('visibilitychange', refresh)
})
onBeforeUnmount(() => {
  clearTimeout(midnight)
  window.removeEventListener('storage', sync)
  document.removeEventListener('visibilitychange', refresh)
})
</script>

<template>
  <div class="post">
    <form class="panel" autocomplete="off" @submit.prevent="save">
      <header>
        <h2>写给未来的自己</h2>
        <time :datetime="today">{{ today }}</time>
      </header>
      <label>信件标题
        <input v-model="title" maxlength="40" placeholder="给一年后的我" required />
      </label>
      <label>正文
        <textarea v-model="text" rows="6" maxlength="3000" placeholder="此刻最想记住的事是什么？" required />
      </label>
      <div class="dates">
        <label>拆信日期
          <input v-model="delivery" type="date" required :min="localDay(new Date(), 1)" />
        </label>
        <div>
          <button v-for="days in [7,30,365]" :key="days" type="button" class="quiet"
            @click="delivery = localDay(new Date(), days)">{{ days }} 天后</button>
        </div>
      </div>
      <p class="note">按本地日期零点解锁。信件仅以明文保存在当前浏览器，清除网站数据会丢失。请勿写入敏感信息。</p>
      <button type="submit" class="site-button primary" :disabled="!title.trim() || !text.trim()">
        <SiteIcon name="mail" />封存这封信
      </button>
      <p v-if="feedback" role="status" class="note">{{ feedback }}</p>
      <p v-if="warning" role="alert" class="note">{{ warning }}</p>
    </form>
    <section class="panel inbox" aria-labelledby="inbox">
      <h2 id="inbox" class="section-title"><SiteIcon name="mail" />本机信箱</h2>
      <p v-if="letters.length" class="note">共 {{ letters.length }} 封 · {{ due }} 封待拆</p>
      <div v-else class="empty">
        <SiteIcon name="mail" :size="44" />
        <p>还没有寄给自己的信</p>
        <span class="note">写下今天的想法，日后回到这里拆信。</span>
      </div>
      <article v-for="letter in letters" :key="letter.key">
        <h3>{{ letter.title }}</h3>
        <span class="note">{{ letter.date }} 封存 · {{ letter.delivery }} 解锁</span>
        <p v-if="active === letter.key && letter.delivery <= today" class="paper">{{ letter.text }}</p>
        <div v-if="removing === letter.key" class="actions">
          <span>永久删除这封信？</span>
          <button type="button" class="quiet" @click="removing = ''">取消</button>
          <button type="button" class="quiet" @click="remove(letter.key)">确认删除</button>
        </div>
        <div v-else class="actions">
          <button v-if="letter.delivery <= today" type="button" class="site-button" :aria-expanded="active === letter.key"
            @click="read(letter)">{{ active === letter.key ? '收起' : letter.read ? '重读' : '拆信' }}</button>
          <span v-else class="sealed"><SiteIcon name="timer" :size="16" />封存中</span>
          <button type="button" class="quiet" @click="removing = letter.key">删除</button>
        </div>
      </article>
    </section>
  </div>
</template>

<style scoped lang="scss">
.post { display: grid; grid-template-columns: 1.25fr 1fr; gap: var(--card-gap); align-items: start; }
.panel { min-width: 0; padding: clamp(16px, 2.2vw, 30px); }
form {
  display: grid; gap: 16px; grid-template-columns: minmax(0, 1fr);
  header {
    display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 10px;
    padding-bottom: 20px; margin-bottom: 4px;
    background: repeating-linear-gradient(-55deg,#eb8875 0 10px,transparent 10px 20px,#6498e8 20px 30px,transparent 30px 40px) bottom / 100% 4px no-repeat;
  }
  time { font-size: .86rem; color: var(--vp-c-text-subtle); }
  label { display: grid; gap: 8px; font-size: .92rem; font-weight: 580; min-width: 0; }
  input, textarea { display: block; font-weight: 400; }
  button.primary { justify-self: start; }
}
.dates { display: flex; align-items: flex-end; flex-wrap: wrap; gap: 8px; }
.dates > div { display: flex; gap: 2px; padding: 7px 0; flex-wrap: wrap; }
.inbox > .note { margin-top: 10px; }
article {
  padding: 18px 0 10px;
  margin-top: 14px;
  border-top: 1px solid var(--vp-c-border);
  h3 { font-size: 1.02rem; overflow-wrap: anywhere; margin: 0 0 6px; }
  .actions { margin-top: 10px; font-size: .88rem; }
  .quiet:last-child { margin-left: auto; }
}
.paper { white-space: pre-wrap; overflow-wrap: anywhere; line-height: 1.9; }
.sealed { display: inline-flex; align-items: center; gap: 5px; color: var(--vp-c-accent); }
.empty { padding: 45px 0; text-align: center; svg { color: var(--vp-c-accent); } }
@media(max-width: 830px) {
  .post { grid-template-columns: minmax(0, 1fr); }
  .inbox:has(article) { grid-row: 1; }
}
</style>

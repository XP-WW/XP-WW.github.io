import { computed, reactive, ref } from 'vue'
import { createFocusHistory } from './focusHistory.js'

export const focusKey = Symbol('lake-focus')
export const phases = ['专注', '短休', '长休']
const storageKey = 'SUHE_FOCUS_SESSION'
const validMinutes = n => Number.isInteger(n) && n >= 1 && n <= 120

// 每个 Vue 应用持有一只钟。用绝对截止时间校正后台标签页的定时器节流。
export function createFocusTimer() {
  const history = createFocusHistory()
  const player = ref(null)
  const minutes = ref([25, 5, 15])
  const mode = ref(0)
  const rounds = ref(0)
  const total = computed(() => minutes.value[mode.value] * 60000)
  const left = ref(total.value)
  const deadline = ref(0)
  const linked = ref(false)
  const running = computed(() => deadline.value !== 0)
  const clock = computed(() => {
    const sec = Math.ceil(left.value / 1000)
    return [Math.floor(sec / 60), sec % 60].map(n => String(n).padStart(2, '0')).join(':')
  })
  let interval, roundId

  function save() {
    try {
      sessionStorage.setItem(storageKey, JSON.stringify({
        mode: mode.value, minutes: minutes.value, left: left.value,
        deadline: deadline.value, rounds: rounds.value, linked: linked.value, roundId,
      }))
    } catch { /* 禁止存储时仍可在站内切换页面。 */ }
  }

  function stop() {
    clearInterval(interval)
    deadline.value = 0
    if (linked.value) player.value?.pause()
  }

  function tick() {
    if (!running.value) return
    left.value = Math.max(0, Math.min(total.value, deadline.value - Date.now()))
    if (!left.value) {
      let planted = false
      if (!mode.value) {
        planted = history.record(roundId, deadline.value, minutes.value[0])
        rounds.value++
      }
      roundId = undefined
      stop()
      save()
      if (planted && typeof CustomEvent === 'function') {
        window.dispatchEvent(new CustomEvent('suhe:achievement', { detail: 'focus' }))
      }
    }
  }

  function pause() {
    // 后台节流时，点暂停或重置可能早于已到期的回调，先结算原来的轮次。
    tick()
    if (running.value) stop()
  }

  function toggle() {
    if (running.value) pause()
    else {
      if (!left.value) left.value = total.value
      deadline.value = Date.now() + left.value
      // 复制标签页也会复制会话。保留本轮标识，暂停、刷新和多个副本只记一次。
      if (!mode.value && !roundId) roundId = globalThis.crypto?.randomUUID?.() ?? Math.random().toString(36).slice(2)
      interval = setInterval(tick, 250)
      if (linked.value) player.value?.play()
    }
    save()
  }

  function reset(next = mode.value) {
    pause()
    roundId = undefined
    mode.value = next
    left.value = total.value
    save()
  }

  function configure(values) {
    if (values.length !== phases.length || !values.every(validMinutes)) return
    const changed = values[mode.value] !== minutes.value[mode.value]
    if (changed) pause()
    minutes.value = [...values]
    if (changed) {
      roundId = undefined
      left.value = total.value
    }
    save()
  }

  function linkMusic(value) {
    linked.value = value
    if (value && running.value) player.value?.play()
    save()
  }

  function mount() {
    document.addEventListener('visibilitychange', tick)
    window.addEventListener('pageshow', tick)
    try {
      const data = JSON.parse(sessionStorage.getItem(storageKey))
      if (!data || !Array.isArray(data.minutes) || data.minutes.length !== phases.length ||
        !data.minutes.every(validMinutes) || !Number.isInteger(data.mode) || !phases[data.mode]) return
      mode.value = data.mode
      minutes.value = data.minutes
      rounds.value = Number.isSafeInteger(data.rounds) && data.rounds >= 0 ? data.rounds : 0
      left.value = Number.isFinite(data.left) && data.left >= 0 && data.left <= total.value ? data.left : total.value
      linked.value = data.linked === true
      if (!mode.value && left.value && typeof data.roundId === 'string' && /^[\da-z-]{1,40}$/.test(data.roundId)) {
        roundId = data.roundId
      }
      if (Number.isFinite(data.deadline) && data.deadline > 0 && data.deadline <= Date.now() + total.value) {
        deadline.value = data.deadline
        roundId ??= String(data.deadline)
        tick()
        // 刷新时只恢复计时，不自动播放声音。
        if (running.value) interval = setInterval(tick, 250)
      }
    } catch { /* 保留默认配置。 */ }
  }

  function unmount() {
    clearInterval(interval)
    document.removeEventListener('visibilitychange', tick)
    window.removeEventListener('pageshow', tick)
  }

  return reactive({
    history, player, minutes, mode, rounds, total, left, clock, running, linked,
    mount, unmount, toggle, reset, configure, linkMusic,
  })
}

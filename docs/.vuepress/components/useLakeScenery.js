import { computed, onBeforeUnmount, onMounted, ref } from 'vue'

export const weatherOptions = [
  { id: 'clear', label: '原景', icon: 'M6 18a4 4 0 1 1 0-8 6 6 0 0 1 11.6-1.6A4.8 4.8 0 1 1 18 18Z' },
  { id: 'rain', label: '细雨', icon: 'M5 14a3.5 3.5 0 1 1 1-7 6 6 0 0 1 11.5.8A3.4 3.4 0 1 1 19 14M9 13l-2 6m6-4-2 6m6-8-2 6' },
  { id: 'snow', label: '落雪', icon: 'M12 2v20M3.4 7l17.2 10M3.4 17 20.6 7M9 4l3 3 3-3M9 20l3-3 3 3M4 11l3.6-1.5L7 5.5M4 13l3.6 1.5-.6 4m13-5.5-3.6 1.5.6 4M20 11l-3.6-1.5.6-4' },
  { id: 'storm', label: '闪电', icon: 'M14 2 4 14h7l-1 8L20 9h-7Z' },
  { id: 'glow', label: '萤火虫', icon: 'M12 11V8m-2-3 2 3 2-3M10 13a3 3 0 1 0 4 0Zm1-3C9 7 2 7 3 12s6 1 8-2Zm2 0c2-3 9-3 8 2s-6 1-8-2ZM3 4h.1M20 18h.1M7 20h.1' },
  { id: 'stars', label: '流星雨', icon: 'M10 11l8-8m-4 10 7-7m-5 11 5-5M8 12l1.6 3.4L13 17l-3.4 1.6L8 22l-1.6-3.4L3 17l3.4-1.6Z' },
]

export const seasons = [
  { id: 'auto', label: '自动' },
  { id: 'spring', label: '春樱' },
  { id: 'summer', label: '夏夜' },
  { id: 'autumn', label: '秋枫' },
  { id: 'winter', label: '冬雪' },
  { id: 'off', label: '关闭' },
]

// 与横幅上的成都时钟一致，不受访客时区影响。
export function seasonAt(now) {
  const month = new Date(now + 8 * 3600000).getUTCMonth() + 1
  return ['winter', 'spring', 'summer', 'autumn'][Math.floor(month / 3) % 4]
}

const seasonKey = 'SUHE_LAKE_SEASON'
const weatherKey = 'SUHE_LAKE_WEATHER'
const pauseKey = 'SUHE_LAKE_PAUSED'
const temporary = new Map()

function save(key, value) {
  try {
    localStorage.setItem(key, value)
    temporary.delete(key)
  } catch { temporary.set(key, value) }
}

function read(key) {
  try { return temporary.get(key) ?? localStorage.getItem(key) } catch { return temporary.get(key) }
}

export function useLakeScenery() {
  const paused = ref(false)
  const weather = ref('clear')

  const seasonChoice = ref('auto')
  const natural = ref('off')
  const season = computed(() => seasonChoice.value === 'auto' ? natural.value : seasonChoice.value)
  let timer

  function updateSeason() {
    const now = Date.now()
    natural.value = seasonAt(now)
    timer = setTimeout(updateSeason, 86400000 - (now + 8 * 3600000) % 86400000)
  }

  function sync(event) {
    if (event?.key && ![weatherKey, seasonKey, pauseKey].includes(event.key)) return
    const setting = read(seasonKey)
    seasonChoice.value = seasons.find(({ id }) => id === setting)?.id ?? 'auto'
    const mode = read(weatherKey)
    weather.value = weatherOptions.find(({ id }) => id === mode)?.id || 'clear'
    paused.value = read(pauseKey) === 'true'
  }

  function toggleMotion() {
    paused.value = !paused.value
    save(pauseKey, String(paused.value))
  }

  function selectWeather(id) {
    weather.value = id
    save(weatherKey, id)
  }

  function selectSeason(id) {
    seasonChoice.value = id
    save(seasonKey, id)
  }

  onMounted(() => {
    sync()
    updateSeason()
    window.addEventListener('storage', sync)
  })
  onBeforeUnmount(() => {
    clearTimeout(timer)
    window.removeEventListener('storage', sync)
  })

  return { weather, paused, toggleMotion, selectWeather, season, seasonChoice, selectSeason }
}

import { onBeforeUnmount, onMounted, ref } from 'vue'

// 浏览器禁用写入时，仍可在当前标签页切换页面。工具与文档分开保存。
const temporaryLists = new Map()

export function useFavorites(storageKey, items) {
  const known = new Set(items.map(({ key }) => key))
  const favorites = ref([])
  const temporary = ref(false)

  function load() {
    temporary.value = temporaryLists.has(storageKey)
    try {
      const saved = temporaryLists.get(storageKey) ?? JSON.parse(localStorage.getItem(storageKey) || '[]')
      favorites.value = Array.isArray(saved) ? [...new Set(saved)].filter(key => known.has(key)) : []
    } catch {
      favorites.value = []
    }
  }

  function toggle(key) {
    const saved = favorites.value
    const next = saved.includes(key) ? saved.filter(item => item !== key) : [key, ...saved]
    favorites.value = next
    try {
      localStorage.setItem(storageKey, JSON.stringify(next))
      temporaryLists.delete(storageKey)
    } catch {
      temporaryLists.set(storageKey, next)
    }
    temporary.value = temporaryLists.has(storageKey)
  }

  function sync(event) {
    if (event.key === storageKey || event.key === null) load()
  }

  onMounted(() => {
    load()
    window.addEventListener('storage', sync)
  })
  onBeforeUnmount(() => window.removeEventListener('storage', sync))
  return { favorites, temporary, toggle }
}

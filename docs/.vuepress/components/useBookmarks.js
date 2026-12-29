import { onMounted, onBeforeUnmount, ref } from 'vue'

// 独立于站长的星标列表，按文章路径存储，避免多标签页互相覆盖。
const prefix = 'SUHE_BOOKMARK:'

export function useBookmarks() {
  const saved = ref(new Set())
  const warning = ref('')

  function load() {
    try {
      saved.value = new Set(Object.keys(localStorage)
        .filter(key => key.startsWith(prefix))
        .map(key => key.slice(prefix.length)))
    } catch { /* 读者尝试收藏时再提示 */ }
  }

  function toggle(path) {
    const exists = saved.value.has(path)
    try {
      if (exists) localStorage.removeItem(prefix + path)
      else localStorage.setItem(prefix + path, '1')
      if (exists) saved.value.delete(path)
      else saved.value.add(path)
      warning.value = ''
    } catch {
      warning.value = '无法更新收藏，请检查浏览器的存储设置。'
    }
  }

  function handleStorage(event) {
    if (event.key === null || event.key.startsWith(prefix)) load()
  }

  onMounted(() => {
    load()
    window.addEventListener('storage', handleStorage)
  })
  onBeforeUnmount(() => window.removeEventListener('storage', handleStorage))
  return { saved, toggle, warning }
}

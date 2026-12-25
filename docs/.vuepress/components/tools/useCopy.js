// 工具组件共用的「复制到剪贴板 + toast 反馈」
import { ref } from 'vue'

let timer = null

export function useCopy(timeout = 1200) {
  const copied = ref(false)

  async function copy(text) {
    try {
      await navigator.clipboard.writeText(String(text))
    } catch {
      // 剪贴板不可用（非安全上下文等）时静默失败
      return
    }
    copied.value = false
    clearTimeout(timer)
    // 等下一帧再置 true，保证连续点击时动画能重放
    requestAnimationFrame(() => {
      copied.value = true
      clearTimeout(timer)
      timer = setTimeout(() => (copied.value = false), timeout)
    })
  }

  return { copied, copy }
}

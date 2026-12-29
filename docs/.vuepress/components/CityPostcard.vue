<script setup>
import { ref, watch, watchEffect } from 'vue'
import SiteIcon from './SiteIcon.vue'
import { drawPostcard } from './cityPostcard.js'

const props = defineProps({ place: { type: Object, required: true }, district: Object })
const dialog = ref(null)
const active = ref(false)
const message = ref('')
const theme = ref('night')
const preview = ref('')
const failed = ref(false)
const drawing = ref(false)

defineExpose({
  open() {
    dialog.value.showModal()
    active.value = true
  },
})

// 新图准备好后再替换旧图，输入文字时预览不闪烁。关闭或离开页面后回收资源。
watch(preview, (url, _, onCleanup) => {
  if (url) onCleanup(() => URL.revokeObjectURL(url))
})

watchEffect(onCleanup => {
  if (!active.value) {
    preview.value = ''
    return
  }
  failed.value = false
  drawing.value = true
  let obsolete = false
  onCleanup(() => { obsolete = true })
  try {
    const canvas = document.createElement('canvas')
    canvas.width = 1440
    canvas.height = 960
    drawPostcard(canvas, props.place, props.district, theme.value, message.value)
    canvas.toBlob(blob => {
      if (obsolete) return
      drawing.value = false
      if (!blob) {
        failed.value = true
        preview.value = ''
        return
      }
      preview.value = URL.createObjectURL(blob)
    })
  } catch {
    failed.value = true
    preview.value = ''
    drawing.value = false
  }
})
</script>

<template>
  <dialog class="city-card panel" ref="dialog" aria-labelledby="city-card-title" @click.self="dialog.close()"
    @close="active = false; message = ''">
    <div class="sheet">
      <header>
        <h2 id="city-card-title">{{ place.name }}明信片</h2>
        <button type="button" autofocus aria-label="关闭明信片" @click="dialog.close()">
          <SiteIcon name="close" />
        </button>
      </header>
      <div class="preview">
        <img v-if="preview" :src="preview" :alt="place.name + '明信片 ' + message" />
        <span v-else-if="failed" role="alert">无法生成明信片，请在支持画布的浏览器中打开。</span>
      </div>
      <label>
        <span>写给收信人的话（选填）</span>
        <input v-model="message" maxlength="22" :placeholder="'寄自' + place.name + '的城市明信片'" />
      </label>
      <div class="controls">
        <div role="group" aria-label="明信片配色">
          <button type="button" :aria-pressed="theme === 'night'" @click="theme = 'night'">
            <SiteIcon name="moon" :size="16" />星夜
          </button>
          <button type="button" :aria-pressed="theme === 'dusk'" @click="theme = 'dusk'">
            <SiteIcon name="sun" :size="16" />晚霞
          </button>
        </div>
        <a class="site-button primary" :href="drawing ? undefined : preview || undefined" :aria-disabled="drawing || !preview"
          :download="place.name + '-城市明信片.png'">保存 PNG</a>
      </div>
      <small>文字只用于本次制图，关闭后清空。手机也可长按图片保存。</small>
    </div>
  </dialog>
</template>

<style scoped lang="scss">
.city-card {
  margin: auto;
  padding: 0;
  width: min(92vw, 680px);
  max-height: 94dvh;
  color: var(--vp-c-text);
  &::backdrop { background: #010d1dbf; backdrop-filter: blur(6px); }
  .sheet { display: grid; gap: 15px; padding: clamp(14px, 3vw, 24px); }
  header, .controls, [role='group'], button { display: flex; align-items: center; }
  header, .controls { justify-content: space-between; flex-wrap: wrap; gap: 10px; }
  h2 { font-size: 1.2rem; }
  button {
    cursor: pointer;
    justify-content: center;
    min-height: 42px;
    min-width: 42px;
    color: inherit;
    border: none;
    background: transparent;
    border-radius: 10px;
    font-size: .92rem;
    gap: 6px;
    padding: 0 10px;
    &:hover { background: var(--vp-c-bg-soft); }
  }
  [role='group'] { border-radius: 10px; background: var(--vp-c-bg-soft); gap: 3px; }
  [aria-pressed='true'] { color: var(--vp-c-accent); box-shadow: inset 0 0 0 1px currentColor; }
  .preview {
    aspect-ratio: 3 / 2;
    width: min(100%, 75dvh);
    justify-self: center;
    background: var(--vp-c-bg-soft);
    border-radius: 9px;
    overflow: hidden;
    img { display: block; width: 100%; height: auto; }
  }
  label { display: grid; gap: 7px; font-size: .9rem; }
  input {
    width: 100%;
    min-width: 0;
    padding: 11px;
    border: 1px solid var(--vp-c-border);
    border-radius: 9px;
    font-size: 1rem;
    color: inherit;
    background: transparent;
  }
  small { color: var(--vp-c-text-subtle); font-size: .82rem; line-height: 1.6; }
}
:global(body:has(.city-card[open])) { overflow: hidden; }
</style>

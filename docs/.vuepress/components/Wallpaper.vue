<script setup>
import { ref, watch } from 'vue'
import SiteIcon from './SiteIcon.vue'

const props = defineProps({ title: String, anchor: { type: Number, default: .5 } })
const editing = defineModel({ type: Boolean, default: false })
const dialog = ref(null)
const preview = ref(null)
const format = ref('电脑')
const offset = ref(50)
const error = ref('')
let shot

const sizes = { 电脑: [2560, 1440], 手机: [1080, 1920], 全景: [] }

function open(source) {
  if (!source || dialog.value.open) return
  shot = document.createElement('canvas')
  shot.width = source.width
  shot.height = source.height
  shot.getContext('2d').drawImage(source, 0, 0)
  const zoom = source.width < 500 ? 6 : 1
  sizes.全景 = [source.width * zoom, source.height * zoom]
  error.value = ''
  editing.value = true
  center()
  render()
  dialog.value.showModal()
}

function center() {
  if (!shot) return
  const [w, h] = sizes[format.value]
  const view = w / h * shot.height
  offset.value = format.value === '全景' ? 50 :
    Math.max(0, Math.min(100, Math.round((props.anchor * shot.width - view / 2) / (shot.width - view) * 100)))
}

function render() {
  if (!shot) return
  const [w, h] = sizes[format.value]
  const canvas = preview.value
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')
  ctx.imageSmoothingEnabled = false
  const view = w / h * shot.height
  ctx.drawImage(shot, (shot.width - view) * offset.value / 100, 0, view, shot.height, 0, 0, w, h)
}

function save() {
  const name = '湖畔-' + props.title + '-' + format.value + '.png'
  preview.value.toBlob(blob => {
    if (!blob) { error.value = '生成失败，请重试。'; return }
    const link = document.createElement('a')
    link.href = URL.createObjectURL(blob)
    link.download = name
    link.click()
    setTimeout(() => URL.revokeObjectURL(link.href), 30000)
  })
}

function release() {
  editing.value = false
  shot = undefined
  preview.value.width = preview.value.height = 1
}
watch(format, center)
watch([format, offset], render)
defineExpose({ open })
</script>

<template>
  <dialog ref="dialog" class="wallpaper" aria-label="保存像素壁纸" @close="release" @click.self="dialog.close()">
    <div>
      <header>
        <strong>保存像素壁纸</strong>
        <button type="button" autofocus aria-label="关闭壁纸预览" @click="dialog.close()"><SiteIcon name="close" /></button>
      </header>
      <div class="formats" role="group" aria-label="壁纸尺寸">
        <button v-for="name in ['电脑', '手机', '全景']" :key="name" type="button"
          :aria-pressed="format === name" @click="format = name">{{ name }}</button>
      </div>
      <canvas ref="preview" width="1" height="1" aria-label="壁纸预览" role="img" />
      <label v-if="format !== '全景'">左右取景<input v-model.number="offset" type="range" min="0" max="100" /></label>
      <footer>
        <span v-if="editing">{{ sizes[format].join(' × ') }}</span>
        <button type="button" class="site-button primary" @click="save">下载 PNG</button>
      </footer>
      <p v-if="error" role="alert">{{ error }}</p>
    </div>
  </dialog>
</template>

<style scoped lang="scss">
.wallpaper {
  width: min(640px, 100% - 24px);
  max-width: none;
  max-height: 94dvh;
  padding: 0;
  border: 0;
  border-radius: 18px;
  background: var(--vp-c-bg-elv);
  color: var(--vp-c-text);
  overscroll-behavior: contain;
  &::backdrop { background: #091328bf; }
  > div { padding: 14px clamp(14px, 3vw, 24px) 20px; }
  canvas { display: block; width: auto; height: auto; max-width: 100%; max-height: 46dvh; margin: 16px auto; border-radius: 8px; }
  header, footer, label, .formats { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
  button { cursor: pointer; }
  header button, .formats button {
    border: 0;
    background: transparent;
    color: inherit;
    font: inherit;
    border-radius: 10px;
    min-height: 40px;
    min-width: 40px;
    display: grid;
    place-items: center;
    &:hover { color: var(--vp-c-accent); }
  }
  .formats {
    margin-top: 8px;
    font-size: .92rem;
    background: var(--vp-c-bg-soft);
    border-radius: 12px;
    padding: 4px;
    button { flex: 1; }
    button[aria-pressed=true] { background: var(--vp-c-bg-elv); color: var(--vp-c-accent); font-weight: 600; }
  }
  label, footer { color: var(--vp-c-text-mute); font-size: .9rem; margin-top: 14px; }
  input { flex: 1; min-width: 0; height: 28px; accent-color: var(--vp-c-accent); }
}
</style>

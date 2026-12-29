<script setup>
import { ref, shallowRef } from 'vue'
import SiteIcon from './SiteIcon.vue'

const editing = defineModel({ type: Boolean, default: false })
const dialog = ref(null)
const snapshot = shallowRef(null)

function open(canvas) {
  if (!canvas || dialog.value.open) return
  // 点击时就取帧。即使首次加载调色组件耗时较长，也保留这一刻的画面。
  // 在独立画布上读像素，避免多次调色导致持续绘制动画的画布切换到软件渲染。
  const copy = document.createElement('canvas')
  copy.width = canvas.width
  copy.height = canvas.height
  const ctx = copy.getContext('2d', { willReadFrequently: true })
  ctx.drawImage(canvas, 0, 0)
  snapshot.value = ctx.getImageData(0, 0, copy.width, copy.height)
  editing.value = true
  dialog.value.showModal()
  dialog.value.scrollTop = 0
}

function release() {
  snapshot.value = null
  editing.value = false
}

defineExpose({ open })
</script>

<template>
  <dialog ref="dialog" class="frame-studio" aria-label="给这一帧调色"
    @click.self="dialog.close()" @close="release">
    <div>
      <header>
        <strong>给这一帧调色</strong>
        <button type="button" autofocus aria-label="关闭调色，回到实验" @click="dialog.close()">
          <SiteIcon name="close" :size="20" />
        </button>
      </header>
      <PixelTool v-if="snapshot" inline :snapshot="snapshot" />
    </div>
  </dialog>
</template>

<style scoped lang="scss">
.frame-studio {
  width: min(1100px, 100% - 20px);
  max-width: none;
  max-height: 94dvh;
  padding: 0;
  border: 0;
  border-radius: 18px;
  color: var(--vp-c-text);
  background: var(--vp-c-bg-elv);
  overscroll-behavior: contain;
  &::backdrop { background: #081129b0; }
  header {
    position: sticky;
    top: 0;
    z-index: 1;
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 4px 8px 4px 18px;
    background: var(--vp-c-bg-elv);
    border-bottom: 1px solid var(--vp-c-border);
  }
  button {
    display: grid;
    place-items: center;
    width: 44px;
    height: 44px;
    border: none;
    border-radius: 50%;
    cursor: pointer;
    background: transparent;
    color: inherit;
    &:hover { background: var(--vp-c-bg-soft); }
  }
  :deep(.studio) { margin: 0; border: none; box-shadow: none; }
}
</style>

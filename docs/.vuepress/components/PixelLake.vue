<script setup>
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useDarkMode } from 'vuepress-theme-hope/client'
import FrameStudio from './FrameStudio.vue'
import SiteIcon from './SiteIcon.vue'
import { createLake, width, shore, depth } from './pixelLake.js'
import { maxLength, parseWave } from './waveFormula.js'

const presets = {
  静水: '0',
  微风: '3 * Math.sin(y * 0.5 - t * 2)',
  叠浪: '5 * Math.sin(y * 0.4 - t * 3)\n+ 2 * Math.cos(y * 1.8 + t * 4)',
}

const { isDarkMode } = useDarkMode()
const canvas = ref(null)
const studio = ref(null)
const editing = ref(false)
const paused = ref(false)
const draft = ref(presets.微风)
const active = ref(draft.value)
const error = ref('')
const message = ref('把开头的 3 改成 8，再点运行。')
let wave = parseWave(active.value)
let paint, observer, motion, frame, last
let time = 0
let visible = false

function tick(now) {
  if (last === undefined) last = now
  if (now - last >= 1000 / 30) {
    const next = time + Math.min(now - last, 100) / 1000
    try {
      paint(wave, next)
      time = next
      last = now
    } catch (e) {
      error.value = e.message
      paused.value = true
      return
    }
  }
  frame = requestAnimationFrame(tick)
}

function syncMotion() {
  cancelAnimationFrame(frame)
  last = undefined
  if (visible && !editing.value && !paused.value && !document.hidden && /\bt\b/.test(active.value)) {
    frame = requestAnimationFrame(tick)
  }
}

function run(source, feedback = '已运行新公式。') {
  draft.value = source
  try {
    const next = parseWave(source)
    paint(next, time)
    wave = next
    active.value = source
    message.value = feedback
    error.value = ''
  } catch (e) {
    error.value = e.message
  }
}

function redraw() {
  paint = createLake(canvas.value, isDarkMode.value)
  paint(wave, time)
}

function preferMotion() {
  paused.value = motion.matches
}

function saveFrame() {
  const picture = document.createElement('canvas')
  picture.width = width * 6
  picture.height = (shore + depth) * 6
  const ctx = picture.getContext('2d')
  ctx.imageSmoothingEnabled = false
  ctx.drawImage(canvas.value, 0, 0, picture.width, picture.height)
  const link = document.createElement('a')
  link.href = picture.toDataURL('image/png')
  link.download = '像素湖畔-' + (isDarkMode.value ? '月夜' : '黄昏') + '.png'
  link.click()
}

onMounted(() => {
  redraw()
  motion = matchMedia('(prefers-reduced-motion: reduce)')
  preferMotion()
  motion.addEventListener('change', preferMotion)
  observer = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting
    syncMotion()
  })
  observer.observe(canvas.value)
  document.addEventListener('visibilitychange', syncMotion)
})

watch(isDarkMode, redraw)
watch([paused, active, editing], syncMotion)
onBeforeUnmount(() => {
  observer.disconnect()
  motion.removeEventListener('change', preferMotion)
  document.removeEventListener('visibilitychange', syncMotion)
  cancelAnimationFrame(frame)
})
</script>

<template>
  <section class="lake-lab" aria-label="湖面倒影实验">
    <div class="scene">
      <canvas ref="canvas" :width="width" :height="shore + depth" role="img"
        aria-label="像素风的山村和湖泊，水面倒影随下方公式变化" />
      <div class="motion">
        <button type="button" aria-haspopup="dialog" aria-label="给这一帧调色" @click="studio.open(canvas)">
          <SiteIcon name="adjust" :size="15" />调色
        </button>
        <button type="button" title="保存当前画面为 PNG" aria-label="保存当前画面为 PNG" @click="saveFrame">
          <SiteIcon name="camera" :size="17" />
        </button>
        <button type="button" @click="paused = !paused">
          <SiteIcon :name="paused ? 'play' : 'pause'" :size="16" />
          {{ paused ? '播放' : '暂停' }}
        </button>
      </div>
    </div>
    <div class="editor">
      <div class="row">
        <label for="wave">水平偏移量</label>
        <div class="presets" role="group" aria-label="预设公式">
          <button v-for="(formula, name) in presets" :key="name" type="button" :aria-pressed="active === formula"
            @click="run(formula, '已切换到' + name + '。')">{{ name }}</button>
        </div>
      </div>
      <textarea id="wave" v-model="draft" :maxlength="maxLength" rows="2" spellcheck="false" autocapitalize="off"
        autocomplete="off" autocorrect="off" :aria-invalid="!!error" aria-describedby="wave-status"
        @input="error = ''; message = '已编辑，点击运行查看效果。'"
        @keydown.ctrl.enter.prevent="run(draft)" @keydown.meta.enter.prevent="run(draft)" />
      <div class="row">
        <span id="wave-status" role="status" :class="{ error }">{{ error || message }}</span>
        <div class="actions">
          <button type="button" @click="run(presets.微风, '已恢复初始公式。')">重置</button>
          <button type="button" class="run" @click="run(draft)">
            <SiteIcon name="play" :size="14" /> 运行
          </button>
        </div>
      </div>
    </div>
  </section>
  <FrameStudio ref="studio" v-model="editing" />
</template>

<style scoped lang="scss">
.lake-lab {
  overflow: hidden;
  margin: 1.5rem 0;
  border: 1px solid var(--vp-c-border);
  border-radius: 18px;
  background: var(--vp-c-bg-elv);
  font-size: .95rem;
  color: var(--vp-c-text);

  button {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 6px;
    min-height: 40px;
    padding: 0 12px;
    color: inherit;
    background: none;
    font: inherit;
    border: 0;
    border-radius: 9px;
    cursor: pointer;
    &:hover { background: var(--vp-c-bg-soft); }
    &:focus-visible { outline: 2px solid var(--vp-c-accent); outline-offset: 2px; }
  }
  .motion {
    position: absolute;
    display: flex;
    top: 12px;
    right: 12px;
    color: white;
    background: rgb(12 21 50 / 72%);
    border-radius: 22px;
    font-size: .85rem;
    button { border-radius: 22px; }
    button:hover { background: #151e48; }
    button:focus-visible { outline-color: white; }
  }
  .run {
    padding: 0 16px;
    color: var(--vp-c-accent-text);
    background: var(--vp-c-accent-bg);
    &:hover { filter: brightness(1.1); background: var(--vp-c-accent-bg); }
  }
}

.scene { position: relative; }
canvas { display: block; width: 100%; height: auto; image-rendering: pixelated; }
.editor { padding: 14px 20px 18px; }
.row, .presets, .actions { display: flex; gap: 6px; align-items: center; }
.row { justify-content: space-between; flex-wrap: wrap; }
label { font-weight: 650; }
.presets {
  font-size: .9rem;
  button[aria-pressed='true'] { color: var(--vp-c-accent); background: var(--vp-c-accent-soft); }
}
.actions { margin-left: auto; }
textarea {
  box-sizing: border-box;
  display: block;
  width: 100%;
  padding: 12px 14px;
  margin: 10px 0 12px;
  border: 1px solid var(--vp-c-border);
  border-radius: 10px;
  background: var(--vp-c-bg-soft);
  color: var(--vp-c-text);
  font: 1rem/1.6 ui-monospace, SFMono-Regular, Consolas, monospace;
  resize: vertical;
  &:focus { outline: 2px solid var(--vp-c-accent); }
}
#wave-status { font-size: .875rem; color: var(--vp-c-text-mute); }
#wave-status.error { color: var(--vp-c-red-1, #c73542); }

@media (max-width: 550px) {
  .editor { padding: 10px 12px 12px; }
  .presets { gap: 0; button { padding: 0 8px; } }
  .lake-lab .motion { top: 6px; right: 6px; button { min-height: 36px; padding: 0 9px; } }
  #wave-status { flex-basis: 100%; }
  textarea { padding: 8px; min-height: 7.5em; }
}
</style>

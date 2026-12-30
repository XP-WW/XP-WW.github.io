<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRoute } from 'vuepress/client'
import FrameStudio from './FrameStudio.vue'
import Wallpaper from './Wallpaper.vue'
import { award } from './cabin.js'
import SiteIcon from './SiteIcon.vue'
import { createSky, width, height } from './starrySky.js'
import { dt, move, response, readParameters } from './spring.js'

const props = defineProps({ inLab: Boolean })
const canvas = ref(null)
const wallpaper = ref(null)
const studio = ref(null)
const editing = ref(false)
const k = ref(100)
const damping = ref(8)
const presets = { 回弹: 8, 平稳: 20, 黏滞: 36 }
const paused = ref(false)
const mode = ref('巡航')
const samples = computed(() => response(k.value, damping.value))
const overshoot = computed(() => Math.max(0, Math.max(...samples.value) - 100).toFixed(1))
const curve = computed(() => samples.value.map((x, i) => i + ',' + (92 - x / 2)).join(' '))
const route = useRoute()
const note = ref('')
const manualLink = ref('')
const linkField = ref(null)

watch([k, damping], () => {
  note.value = ''
  manualLink.value = ''
}, { flush: 'sync' })

async function share() {
  const params = new URLSearchParams()
  if (props.inLab) params.set('demo', 'star')
  params.set('k', String(k.value))
  params.set('c', String(damping.value))
  const link = location.origin + location.pathname + '?' + params + '#spring-lab'
  const unchanged = () => canvas.value && params.get('k') === String(k.value) && params.get('c') === String(damping.value)
  try {
    await navigator.clipboard.writeText(link)
    if (!unchanged()) return
    manualLink.value = ''
    note.value = '已复制链接，打开即可查看这组参数。'
  } catch {
    if (!unchanged()) return
    note.value = '请手动复制参数链接。'
    manualLink.value = link
    await nextTick()
    linkField.value?.focus({ preventScroll: true })
    linkField.value?.select()
  }
}

let draw, frame, previous, observer, motion
let visible = false
let time = 0
let remainder = 0
const x = { x: 0, v: 0 }
const y = { x: 0, v: 0 }
const target = { x: 0, y: 0 }
const trail = []

function patrol() {
  target.x = width / 2 + 150 * Math.sin(time * 1.16)
  target.y = 86 - 43 * Math.sin(time * 2.32 + .37)
}

function record() {
  trail.push({ x: x.x, y: y.x, age: time })
  if (trail.length > 100) trail.shift()
}

function step() {
  time += dt
  if (mode.value === '巡航') patrol()
  move(x, target.x, k.value, damping.value)
  move(y, target.y, k.value, damping.value)
  // 快速甩动时在画布边缘停住，避免低阻尼的流星飞出视野。
  if (mode.value === '跟随') {
    contain(x, width)
    contain(y, height)
  }
  record()
}

function contain(axis, extent) {
  if (axis.x < 9 || axis.x > extent - 9) {
    axis.x = Math.max(9, Math.min(extent - 9, axis.x))
    axis.v = 0
  }
}

function paint() {
  draw(trail, target, mode.value !== '巡航')
}

function reset(auto) {
  mode.value = auto ? '巡航' : '定点'
  trail.length = 0
  x.v = y.v = time = remainder = 0
  x.x = 110
  y.x = 126
  target.x = 300
  target.y = 72
  if (auto) {
    // 预演一段轨迹，静态偏好的读者也能看见完整的拖尾。
    time = -1.8
    patrol()
    x.x = target.x
    y.x = target.y
    for (let i = 0; i < 252; i++) step()
  } else {
    record()
  }
  paint()
}

function settled() {
  return mode.value !== '巡航' && trail.length === 100 &&
    trail.every(p => Math.hypot(p.x - target.x, p.y - target.y) < .05)
}

function tick(now) {
  if (previous != null) remainder += Math.min(.1, (now - previous) / 1000)
  previous = now
  if (remainder >= dt) {
    while (remainder >= dt) {
      step()
      remainder -= dt
    }
    paint()
    if (settled()) {
      frame = undefined
      previous = undefined
      return
    }
  }
  frame = requestAnimationFrame(tick)
}

function sync() {
  cancelAnimationFrame(frame)
  frame = previous = undefined
  if (!editing.value && !paused.value && visible && !document.hidden) frame = requestAnimationFrame(tick)
}

watch(editing, sync)

function start(auto) {
  if (!auto) award('lab')
  reset(auto)
  paused.value = false
  sync()
}

function aim(left, top) {
  mode.value = '跟随'
  target.x = Math.min(width - 12, Math.max(12, left))
  target.y = Math.min(height - 12, Math.max(12, top))
  if (paused.value) paint()
  else if (frame == null) sync()
}

function point(e) {
  if (!e.isPrimary) return
  const rect = canvas.value.getBoundingClientRect()
  aim((e.clientX - rect.left) * width / rect.width, (e.clientY - rect.top) * height / rect.height)
}

function key(e) {
  const offset = { ArrowLeft: [-24, 0], ArrowRight: [24, 0], ArrowUp: [0, -20], ArrowDown: [0, 20] }[e.key]
  if (!offset) return
  e.preventDefault()
  aim(target.x + offset[0], target.y + offset[1])
}

function changeMotion() {
  paused.value = motion.matches
  sync()
}

onMounted(() => {
  draw = createSky(canvas.value)
  watch([() => route.query.k, () => route.query.c], ([stiffness, resistance]) => {
    if (!canvas.value) return
    const values = readParameters(stiffness, resistance)
    k.value = values?.k ?? 100
    damping.value = values?.c ?? 8
    if (values) note.value = '已载入分享的参数，点「定点测试」比较轨迹。'
    else if (stiffness != null || resistance != null) note.value = '参数超出范围，已恢复默认值。'
    reset(true)
  }, { immediate: true })
  motion = matchMedia('(prefers-reduced-motion: reduce)')
  changeMotion()
  motion.addEventListener('change', changeMotion)
  observer = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting
    sync()
  })
  observer.observe(canvas.value)
  document.addEventListener('visibilitychange', sync)
})
onBeforeUnmount(() => {
  cancelAnimationFrame(frame)
  observer.disconnect()
  motion.removeEventListener('change', changeMotion)
  document.removeEventListener('visibilitychange', sync)
})
</script>

<template>
  <section class="spring-lab" id="spring-lab" aria-label="弹簧跟随实验">
    <div class="sky">
      <canvas ref="canvas" width="1440" height="648" tabindex="0"
        aria-label="极光下的流星，点击、移动指针或使用方向键设置目标"
        @pointerdown="point" @pointermove="point" @keydown="key" />
      <div class="sky-tools">
        <button type="button" aria-haspopup="dialog" @click="wallpaper.open(canvas)">壁纸</button>
        <button type="button" aria-haspopup="dialog" aria-label="给这一帧调色" @click="studio.open(canvas)">
          <SiteIcon name="adjust" :size="15" />调色
        </button>
        <button type="button" @click="start(true)" aria-label="重新巡航"><SiteIcon name="reset" :size="15" />巡航</button>
        <button type="button" @click="paused = !paused; sync()">
          <SiteIcon :name="paused ? 'play' : 'pause'" :size="15" />{{ paused ? '播放' : '暂停' }}
        </button>
      </div>
    </div>
    <div class="controls">
      <div class="bar">
        <span role="status">{{ paused ? '已暂停，点播放继续' : mode === '定点' ? '从同一起点飞向圆环' : '点击星空或用方向键设定目标' }}</span>
        <div role="group" aria-label="弹簧预设">
          <button v-for="(value, name) in presets" :key="name" type="button"
            :aria-pressed="k === 100 && damping === value" @click="k = 100; damping = value">{{ name }}</button>
        </div>
      </div>
      <div class="parameters">
        <div class="sliders">
          <label>弹力系数 <b>k</b><output>{{ k }}</output>
            <input v-model.number="k" type="range" min="25" max="225" step="5" aria-label="弹力系数" />
          </label>
          <label>阻尼系数 <b>c</b><output>{{ damping }}</output>
            <input v-model.number="damping" type="range" min="4" max="40" step="1" aria-label="阻尼系数" />
          </label>
        </div>
        <div class="response">
          <div class="caption">2 秒内最大超调 <strong>{{ overshoot }}%</strong></div>
          <svg viewBox="0 0 240 96" preserveAspectRatio="none" role="img" :aria-label="'从 0 移动到 100 的位置曲线，最大超调 ' + overshoot + '%'">
            <path d="M0 42H240" stroke="currentColor" stroke-dasharray="4 4" opacity=".55" />
            <polyline :points="curve" stroke="var(--vp-c-accent)" stroke-width="2.5" fill="none" vector-effect="non-scaling-stroke" />
          </svg>
        </div>
      </div>
      <div class="bar">
        <button type="button" class="share" @click="share"><SiteIcon name="copy" :size="15" />复制参数链接</button>
        <button type="button" class="trial" @click="start(false)"><SiteIcon name="play" :size="14" />定点测试</button>
      </div>
      <p v-if="note" class="note" role="status">{{ note }}</p>
      <input v-if="manualLink" ref="linkField" readonly aria-label="参数链接" :value="manualLink" @click="$event.target.select()" />
    </div>
  </section>
  <FrameStudio ref="studio" v-model="editing" />
  <Wallpaper ref="wallpaper" v-model="editing" title="流星" />
</template>

<style scoped lang="scss">
.spring-lab {
  margin: 1.5rem 0;
  scroll-margin-top: calc(var(--navbar-height) + 12px);
  background: var(--vp-c-bg-elv);
  border: 1px solid var(--vp-c-border);
  color: var(--vp-c-text);
  border-radius: 18px;
  overflow: hidden;
  font-size: .9rem;
  font-variant-numeric: tabular-nums;
  button {
    cursor: pointer;
    display: flex;
    align-items: center;
    gap: 5px;
    padding: 0 12px;
    font: inherit;
    color: inherit;
    background: transparent;
    border: 0;
    border-radius: 10px;
    min-height: 40px;
    &:hover { background: var(--vp-c-bg-soft); }
    &[aria-pressed='true'] { color: var(--vp-c-accent); background: var(--vp-c-accent-soft); }
    &.trial { background: var(--vp-c-accent-bg); color: var(--vp-c-accent-text); padding: 0 16px; }
    &.share { color: var(--vp-c-text-mute); padding: 0 6px; }
  }
  :focus-visible { outline: 2px solid var(--vp-c-accent); outline-offset: 2px; }
}
.sky {
  position: relative;
  background: #0e2048 url('../assets/starry-sky.png') center / cover;
  canvas {
    width: 100%;
    display: block;
    cursor: crosshair;
    touch-action: pan-y pinch-zoom;
    &:focus-visible { outline: 3px solid #ffcf77; outline-offset: -3px; }
  }
  .sky-tools {
    position: absolute;
    top: 10px;
    right: 10px;
    display: flex;
    background: #091639b5;
    border-radius: 25px;
    color: #fff;
    button {
      border-radius: inherit;
      &:hover { background: #091639; }
      &:focus-visible { outline-color: white; }
    }
  }
}
.controls { padding: 12px clamp(12px, 3vw, 22px) 16px; }
.bar, .bar div, label, .caption { display: flex; align-items: center; }
.bar, .caption { justify-content: space-between; flex-wrap: wrap; gap: 5px; }
.bar > span { color: var(--vp-c-text-mute); font-size: .85rem; }
.parameters { display: grid; grid-template-columns: 1fr 1fr; gap: 32px; margin: 14px 0; }
.sliders { display: grid; gap: 10px; }
label {
  flex-wrap: wrap;
  gap: 4px 6px;
  b { color: var(--vp-c-text-mute); font: italic 1rem Georgia, serif; }
  output { margin-left: auto; color: var(--vp-c-accent); font-weight: 650; }
}
input[type=range] { width: 100%; height: 26px; margin: 0; cursor: pointer; accent-color: var(--vp-c-accent); }
.note { margin: 10px 0 0; font-size: .85rem; color: var(--vp-c-text-mute); }
input[readonly] {
  box-sizing: border-box;
  width: 100%;
  padding: 8px;
  font-size: 1rem;
  color: inherit;
  border: 1px solid var(--vp-c-border);
  border-radius: 8px;
  background: var(--vp-c-bg-soft);
}
.response { background: var(--vp-c-bg-soft); padding: 10px 14px; border-radius: 12px; }
.caption { font-size: .85rem; strong { color: var(--vp-c-accent); } }
svg[role='img'] { display: block; width: 100%; height: 86px; }
@media (max-width: 560px) {
  .sky .sky-tools { top: auto; right: 6px; bottom: 5px; button { font-size: .8rem; min-height: 34px; padding: 0 9px; } }
  .parameters { grid-template-columns: minmax(0, 1fr); gap: 12px; }
  .sliders { grid-template-columns: 1fr 1fr; gap: 18px; }
  label { font-size: .82rem; b { display: none; } }
  .bar:first-child { justify-content: center; }
  .bar:first-child > span { flex-basis: 100%; text-align: center; }
  .response { padding: 8px 12px; }
  svg[role='img'] { height: 62px; }
}
</style>

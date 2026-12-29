<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, ref, shallowRef, watch } from 'vue'
import SiteIcon from './SiteIcon.vue'
import { places } from '../data/places.js'
import { boundedView, clamp, distanceScale, fitAreas, limits, visibleLabels, zoomAt } from './placeMap.js'

const props = defineProps({
  current: { type: String, required: true },
  focusPlaces: { type: Array, required: true },
})
const emit = defineEmits(['select', 'overview', 'loaded', 'postcard'])
const map = shallowRef(null)
const failed = ref(false)
const surface = ref(null)
const modal = ref(null)
const expand = ref(null)
const fullscreen = ref(false)
const screen = shallowRef({ width: 720, height: 560 })
const view = shallowRef(null)
const overview = computed(() => fitAreas(Object.values(map.value.districts), screen.value))
const range = computed(() => limits(overview.value))
const zoom = computed(() => view.value.k / range.value.min)
const labels = computed(() => visibleLabels(map.value, props.current, view.value, screen.value, zoom.value))
const bar = computed(() => distanceScale(view.value))
const hovered = ref('')
const transform = computed(() => {
  const { x, y, k } = view.value
  return 'translate(' + (screen.value.width / 2 - x * k) + ' ' + (screen.value.height / 2 - y * k) + ') scale(' + k + ')'
})

let observer, animation, controller
function step(direction) {
  const index = places.findIndex(p => p.name === props.current)
  emit('select', places[(index + direction + places.length) % places.length])
}

function change(next, animate = false) {
  cancelAnimationFrame(animation)
  const end = boundedView(next, screen.value, map.value.size, range.value)
  if (!animate || !view.value || matchMedia('(prefers-reduced-motion: reduce)').matches) {
    view.value = end
    return
  }
  const start = view.value
  const time = performance.now()
  function frame(now) {
    const t = 1 - (1 - clamp((now - time) / 360, 0, 1)) ** 3
    view.value = boundedView({
      x: start.x + (end.x - start.x) * t,
      y: start.y + (end.y - start.y) * t,
      k: start.k * (end.k / start.k) ** t,
    }, screen.value, map.value.size, range.value)
    if (t < 1) animation = requestAnimationFrame(frame)
  }
  animation = requestAnimationFrame(frame)
}

function fit(animate) {
  if (!map.value) return
  const areas = props.focusPlaces.map(p => map.value.districts[p.name])
  change(fitAreas(areas, screen.value), animate)
}

watch(() => props.focusPlaces, () => fit(true))

async function load() {
  failed.value = false
  controller = new AbortController()
  try {
    const response = await fetch('/maps/regions.json', { signal: controller.signal })
    if (!response.ok) throw new Error()
    const data = await response.json()
    if (!places.every(p => data.districts[p.name]?.d)) throw new Error()
    map.value = data
    emit('loaded', data.districts)
    fit(false)
  } catch (error) {
    if (error.name !== 'AbortError') failed.value = true
  }
}

onMounted(() => {
  observer = new ResizeObserver(([{ contentRect: { width, height } }]) => {
    if (!width || !height) return
    screen.value = { width, height }
    fit(false)
  })
  observer.observe(surface.value)
  load()
})
onBeforeUnmount(() => {
  controller?.abort()
  observer?.disconnect()
  cancelAnimationFrame(animation)
})

function magnify(factor, dx = 0, dy = 0, animate = false) {
  const k = clamp(view.value.k * factor, range.value.min, range.value.max)
  change(zoomAt(view.value, k, dx, dy), animate)
}

function wheel(e) {
  // 普通滚轮留给长页面。地图全屏或指针配合修饰键时，以指针为中心缩放。
  if (!fullscreen.value && !e.ctrlKey && !e.metaKey) return
  e.preventDefault()
  const rect = surface.value.getBoundingClientRect()
  magnify(Math.exp(-clamp(e.deltaY, -100, 100) * .005),
    e.clientX - rect.left - rect.width / 2, e.clientY - rect.top - rect.height / 2)
}

function pan(dx, dy) {
  const { x, y, k } = view.value
  change({ k, x: x - dx / k, y: y - dy / k })
}

const pointers = new Map()
let moved = false
function grab(e) {
  if (e.button !== 0) return
  cancelAnimationFrame(animation)
  moved = pointers.size > 0
  pointers.set(e.pointerId, { x: e.clientX, y: e.clientY })
}

function drag(e) {
  const old = pointers.get(e.pointerId)
  if (!old) return
  const dx = e.clientX - old.x, dy = e.clientY - old.y
  if (!moved && Math.hypot(dx, dy) < 5) return
  if (!e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.setPointerCapture(e.pointerId)
  moved = true
  hovered.value = ''
  if (pointers.size === 2) {
    const other = [...pointers.values()].find(p => p !== old)
    const dist = Math.hypot(old.x - other.x, old.y - other.y)
    const rect = surface.value.getBoundingClientRect()
    if (dist > 0) magnify(Math.hypot(e.clientX - other.x, e.clientY - other.y) / dist,
      (old.x + other.x - rect.width) / 2 - rect.left, (old.y + other.y - rect.height) / 2 - rect.top)
    pan(dx / 2, dy / 2)
  } else pan(dx, dy)
  pointers.set(e.pointerId, { x: e.clientX, y: e.clientY })
}

function pick(name, e) {
  if (moved && e.detail) return
  hovered.value = ''
  emit('select', places.find(p => p.name === name))
}

function key(e) {
  const actions = {
    ArrowLeft: () => pan(60, 0), ArrowRight: () => pan(-60, 0),
    ArrowUp: () => pan(0, 60), ArrowDown: () => pan(0, -60),
    '+': () => magnify(1.5), '=': () => magnify(1.5), '-': () => magnify(1 / 1.5),
    Home: () => emit('overview'),
  }
  if (!Object.hasOwn(actions, e.key) || e.ctrlKey || e.metaKey) return
  e.preventDefault()
  actions[e.key]()
}

async function toggleFull() {
  if (modal.value.open) modal.value.close()
  else {
    fullscreen.value = true
    await nextTick()
    modal.value.showModal()
    expand.value.focus({ preventScroll: true })
  }
}

async function closeFull() {
  fullscreen.value = false
  await nextTick()
  expand.value?.focus({ preventScroll: true })
}
</script>

<template>
  <div class="viewport">
    <dialog id="full-atlas" ref="modal" aria-label="全屏旅行地图" @close="closeFull" />
    <Teleport defer to="#full-atlas" :disabled="!fullscreen">
      <div ref="surface" class="map-surface" :class="{ fullscreen }">
        <template v-if="map && view">
          <svg class="geography" :class="{ interactive: fullscreen || zoom > 1.02 }"
            tabindex="0" role="group" aria-label="旅行地图。用方向键平移，加减键缩放，Home 查看全部足迹。"
            @keydown="key" @wheel="wheel" @pointerdown="grab" @pointermove="drag"
            @pointercancel="pointers.delete($event.pointerId)" @pointerup="pointers.delete($event.pointerId)"
            @lostpointercapture.self="pointers.delete($event.pointerId)" @pointerleave="hovered = ''">
            <defs>
              <linearGradient id="terrain" x1="0" y1="0" x2=".6" y2=".9">
                <stop stop-color="#253d46" /><stop offset="1" stop-color="#103e40" />
              </linearGradient>
              <linearGradient id="lit" x1="0" y1="0" x2=".45" y2="1">
                <stop stop-color="#19deda" /><stop offset="1" stop-color="#00badc" />
              </linearGradient>
              <clipPath id="atlas-land"><path :d="map.land" clip-rule="evenodd" /></clipPath>
            </defs>
            <g :transform="transform">
              <g class="base">
                <path :d="map.land" fill="url(#terrain)" fill-rule="evenodd" />
                <image href="/maps/relief.webp" :width="map.size[0]" :height="map.size[1]" preserveAspectRatio="none" />
                <path :d="map.lakes" fill="#104365" fill-rule="evenodd" />
                <path :d="map.rivers" class="rivers" vector-effect="non-scaling-stroke" />
                <path :d="map.borders" class="borders" clip-path="url(#atlas-land)" vector-effect="non-scaling-stroke" />
              </g>
              <path v-for="place in places" :key="place.name" :d="map.districts[place.name].d"
                class="district" :class="{ active: place.name === current }" :data-city="place.name"
                fill-rule="evenodd" vector-effect="non-scaling-stroke" role="button" tabindex="0"
                :aria-label="'聚焦' + place.name" :aria-pressed="place.name === current"
                @pointerenter="$event.pointerType === 'mouse' && !pointers.size && (hovered = place.name)"
                @pointerleave="hovered = ''" @click="pick(place.name, $event)"
                @keydown.enter.prevent="pick(place.name, $event)" @keydown.space.prevent="pick(place.name, $event)">
                <title>{{ place.fullName }}</title>
              </path>
              <path class="highlight" :d="map.districts[current].d" fill-rule="evenodd" vector-effect="non-scaling-stroke" />
              <path v-if="hovered && hovered !== current" class="hover" :d="map.districts[hovered].d"
                fill-rule="evenodd" vector-effect="non-scaling-stroke" />
            </g>
            <g v-for="label in labels" :key="label.name" :transform="'translate(' + label.cx + ' ' + label.cy + ')'"
              class="map-name" :class="{ active: label.active, visited: label.visited }" aria-hidden="true"
              @pointerenter="label.visited && $event.pointerType === 'mouse' && !pointers.size && (hovered = label.name)"
              @pointerleave="hovered = ''"
              @click="label.visited && pick(label.name, $event)">
              <template v-if="label.active">
                <line :x2="-label.dx" :y2="-label.dy" stroke="white" stroke-width="1.5" />
                <circle :cx="-label.dx" :cy="-label.dy" r="8" fill="#eaffff66" />
                <circle :cx="-label.dx" :cy="-label.dy" r="4" stroke="white" stroke-width="2" fill="#047885" />
                <rect :x="-label.w" y="-15" :width="label.w * 2" height="30" rx="10" />
              </template>
              <circle v-else-if="label.small" :cy="-label.dy" r="2.75" fill="white" stroke="#087e91" />
              <text :font-size="label.font" text-anchor="middle" dy=".35em">{{ label.name }}</text>
            </g>
          </svg>
          <div class="shade" />
          <button type="button" class="all" @click="emit('overview')">
            <SiteIcon name="compass" :size="17" />全部足迹
          </button>
          <button v-if="fullscreen" class="postcard" type="button" aria-haspopup="dialog" @click="emit('postcard')">
            <SiteIcon name="camera" :size="17" />明信片
          </button>
          <button ref="expand" type="button" class="expand" :aria-label="fullscreen ? '退出全屏' : '全屏查看地图'" @click="toggleFull">
            <SiteIcon :name="fullscreen ? 'minimize' : 'fullscreen'" :size="18" />
          </button>
          <div class="zoom">
            <button type="button" aria-label="放大地图" :disabled="view.k >= range.max - 1e-6" @click="magnify(1.65, 0, 0, true)">+</button>
            <button type="button" aria-label="缩小地图" :disabled="zoom <= 1.001" @click="magnify(1 / 1.65, 0, 0, true)">−</button>
            <button type="button" :aria-label="'定位到' + current" @click="emit('select', places.find(p => p.name === current))">
              <SiteIcon name="pin" :size="18" />
            </button>
          </div>
          <div class="scale" :style="{ width: bar.width + 'px' }">{{ bar.km }} 公里</div>
          <div v-if="fullscreen" class="switcher">
            <button type="button" aria-label="上一处足迹" @click="step(-1)"><SiteIcon name="back" :size="17" /></button>
            <select aria-label="全屏选择地点" :value="current"
              @change="emit('select', places.find(p => p.name === $event.target.value))">
              <option v-for="place in places" :key="place.name" :value="place.name">{{ place.name }}</option>
            </select>
            <button type="button" aria-label="下一处足迹" @click="step(1)"><SiteIcon name="arrow" :size="17" /></button>
          </div>
          <div class="credits">
            <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">© OpenStreetMap contributors</a>
            · <a href="https://www.naturalearthdata.com/" target="_blank" rel="noopener noreferrer">Natural Earth</a>
          </div>
        </template>
        <div v-else-if="failed" class="state" role="alert">
          地图加载失败，仍可从列表选择地点。
          <button type="button" @click="load">重试</button>
        </div>
        <div v-else class="state" role="status">正在加载旅行地图…</div>
      </div>
    </Teleport>
  </div>
</template>

<style scoped lang="scss">
.viewport { min-width: 0; position: relative; min-height: clamp(540px, 64vh, 670px); }
.map-surface {
  position: absolute;
  inset: 0;
  isolation: isolate;
  overflow: hidden;
  color: #fff;
  background: radial-gradient(ellipse at 55% 65%, #154366, #0b2345 88%);
  user-select: none;
  button, .zoom {
    background: #061d2bed;
    color: #ebfeff;
    border: 1px solid #bcf6ff4d;
    border-radius: 12px;
    box-shadow: 0 3px 14px #02101e4d;
  }
  button {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 6px;
    font-weight: 550;
    font-family: inherit;
    font-size: .85rem;
    cursor: pointer;
    height: 42px;
    min-width: 42px;
    padding: 0;
    &:hover:not(:disabled) { color: #7cfff1; background-color: #123745; }
    &:disabled { color: #bde3ec66; cursor: default; }
  }
  :focus-visible { outline: 3px solid #ffda8e; outline-offset: 1px; }
}
dialog {
  width: 100vw;
  height: 100dvh;
  max-width: none;
  max-height: none;
  border: none;
  margin: 0;
  padding: 0;
  background: #0c2743;
  overscroll-behavior: contain;
  &::backdrop { background: #081d2d; }
}
.geography, .shade {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
}
.geography {
  display: block;
  cursor: grab;
  touch-action: pan-y;
  &.interactive { touch-action: none; }
  &:active { cursor: grabbing; }
  &:focus-visible { outline-offset: -4px; }
}
.shade {
  pointer-events: none;
  background: radial-gradient(ellipse, transparent 53%, #02162442), linear-gradient(to top, #0518288c, transparent 8%);
}
.base {
  pointer-events: none;
  image { mix-blend-mode: soft-light; opacity: .78; }
  .rivers { stroke: #468fbc77; stroke-width: 1.05; fill: none; }
  .borders { stroke: #96c3cc61; stroke-width: 1.1; fill: none; }
}
.district {
  cursor: pointer;
  stroke: #62fcf1;
  stroke-opacity: .86;
  stroke-width: 1.05;
  fill: url(#lit);
  fill-opacity: .63;
  &.active { fill-opacity: .9; }
  &:focus-visible { fill: #ffdc7c; fill-opacity: 1; outline: none; }
}
.highlight, .hover {
  pointer-events: none;
  fill: #9dfff879;
  stroke: white;
  stroke-width: 2.25;
  stroke-linejoin: round;
}
.hover { fill: #48fff880; stroke-width: 1.65; }
.map-name {
  pointer-events: none;
  text {
    font-weight: 500;
    fill: #b0ccd3;
    stroke: #092430;
    stroke-width: 3.5;
    stroke-linejoin: round;
    paint-order: stroke;
  }
  &.visited {
    cursor: pointer;
    pointer-events: visiblePainted;
    text { font-weight: 700; fill: white; stroke: #074051; }
    &:hover text { fill: #ffffbe; }
  }
  &.active {
    line, circle { pointer-events: none; }
    rect { fill: #062d3c; stroke: #89fff9; stroke-width: 1.5; filter: drop-shadow(0 0 5px #17dff2cc); }
    text { stroke: none; }
  }
}
.all, .expand, .zoom, .scale, .credits { position: absolute; }
.map-surface .all { left: 15px; top: 15px; padding: 0 12px; }
.map-surface .postcard { position: absolute; right: 66px; top: 15px; padding: 0 10px; }
.expand { right: 15px; top: 15px; }
.zoom {
  right: 15px;
  bottom: 40px;
  overflow: hidden;
  button {
    border: none;
    background: transparent;
    font-size: 1.35rem;
    box-shadow: none;
    border-radius: 0;
    &:focus-visible { outline-offset: -3px; }
    & + button { border-top: 1px solid #abf5ff38; }
  }
}
.switcher {
  position: absolute;
  bottom: max(34px, env(safe-area-inset-bottom));
  left: 50%;
  transform: translateX(-50%);
  display: flex;
  align-items: center;
  background: #061d2bed;
  border: 1px solid #8af7ef7d;
  border-radius: 22px;
  box-shadow: 0 3px 14px #02101e4d;
  select {
    color: #fff;
    background: #081f2e;
    border: 0;
    font: inherit;
    font-size: 15px;
    text-align: center;
    cursor: pointer;
    height: 40px;
  }
  button { border: 0; border-radius: 50%; background: transparent; box-shadow: none; }
}
.scale {
  bottom: 16px;
  left: 16px;
  text-align: center;
  line-height: 1;
  white-space: nowrap;
  font-size: 11px;
  font-weight: 600;
  text-shadow: 0 1px 3px black;
  padding-bottom: 6px;
  border-bottom: 2px solid;
  pointer-events: none;
  &::before, &::after { content: ''; position: absolute; height: 6px; width: 2px; bottom: -1px; background: white; }
  &::before { left: 0; }
  &::after { right: 0; }
}
.credits {
  bottom: 0;
  right: 0;
  color: #dcf6ff;
  font-size: 10px;
  padding: 4px 7px;
  background: #031926b0;
  border-top-left-radius: 7px;
  a { color: inherit; text-decoration: none; &:hover { text-decoration: underline; } }
}
.state { position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; flex-wrap: wrap; padding: 12px; gap: 10px; button { padding: 0 12px; } }
@media (max-width: 780px) {
  .viewport { min-height: clamp(360px, 117vw, 510px); }
  .map-surface .all { left: 10px; top: 10px; }
  .map-surface .postcard { right: 60px; top: 10px; }
  .expand { right: 10px; top: 10px; }
  .zoom { right: 10px; bottom: 33px; }
  .scale { left: 10px; bottom: 30px; }
  .credits { font-size: 10px; }
  .fullscreen .scale { bottom: 96px; }
}
</style>

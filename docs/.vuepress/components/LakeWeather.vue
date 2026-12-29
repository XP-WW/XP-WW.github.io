<script setup>
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { createWeather } from './lakeWeather.js'

const props = defineProps({ weather: String, still: Boolean })
const canvas = ref(null)
let observer, reduced, frame, draw, previous
let elapsed = 0

function tick(now) {
  if (now - previous >= 40) {
    elapsed += Math.min(.1, (now - previous) / 1000)
    previous = now
    draw(elapsed)
  }
  frame = requestAnimationFrame(tick)
}

function sync() {
  cancelAnimationFrame(frame)
  if (!draw || document.hidden || props.still || reduced.matches) return
  previous = performance.now()
  frame = requestAnimationFrame(tick)
}

function repaint() {
  const element = canvas.value
  const ctx = element.getContext('2d')
  if (!ctx || !element.clientWidth || !element.clientHeight) return
  const scale = Math.max(2, element.clientWidth / 800, element.clientHeight / 450)
  element.width = Math.round(element.clientWidth / scale)
  element.height = Math.round(element.clientHeight / scale)
  draw = createWeather(ctx, props.weather)
  draw(elapsed)
  sync()
}

watch(() => props.still, sync)
watch(() => props.weather, () => {
  elapsed = 0
  repaint()
})

onMounted(() => {
  reduced = matchMedia('(prefers-reduced-motion: reduce)')
  reduced.addEventListener('change', sync)
  document.addEventListener('visibilitychange', sync)
  observer = new ResizeObserver(repaint)
  observer.observe(canvas.value)
})
onBeforeUnmount(() => {
  observer.disconnect()
  cancelAnimationFrame(frame)
  reduced.removeEventListener('change', sync)
  document.removeEventListener('visibilitychange', sync)
})
</script>

<template>
  <canvas ref="canvas" class="lake-weather" :class="weather" aria-hidden="true" />
</template>

<style scoped>
.lake-weather {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
  image-rendering: pixelated;
}
.rain { background: linear-gradient(#19355662, #264f7928); }
.storm { background: linear-gradient(#0c1949bf, #16295360); }
.snow { background: linear-gradient(#b3d7ff27, #e9f7ff4d); }
.glow { background: linear-gradient(#25175842, #06304566); }
.stars { background: linear-gradient(#0a135aaa, #1b276444 50%, transparent); }
</style>

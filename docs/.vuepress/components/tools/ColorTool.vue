<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { useCopy } from './useCopy.js'

const { copied, copy } = useCopy()

const hex = ref('#3eaf7c')
const rgb = ref('rgb(62, 175, 124)')
const hsl = ref('hsl(153, 48%, 46%)')

function clamp(n, min, max) {
  return Math.min(Math.max(n, min), max)
}

const rgbValue = computed(() => {
  const raw = hex.value.trim()
  const m = raw.match(/^#?([0-9a-f]{3}|[0-9a-f]{6})$/i)
  if (!m) return null
  let h = m[1]
  if (h.length === 3) h = [...h].map((c) => c + c).join('')
  return {
    r: parseInt(h.slice(0, 2), 16),
    g: parseInt(h.slice(2, 4), 16),
    b: parseInt(h.slice(4, 6), 16),
  }
})

const toHslParts = (r, g, b) => {
  r /= 255; g /= 255; b /= 255
  const max = Math.max(r, g, b)
  const min = Math.min(r, g, b)
  const l = (max + min) / 2
  let h = 0, s = 0
  if (max !== min) {
    const d = max - min
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min)
    if (max === r) h = (g - b) / d + (g < b ? 6 : 0)
    else if (max === g) h = (b - r) / d + 2
    else h = (r - g) / d + 4
    h *= 60
  }
  return { h, s, l }
}

const toHslString = (r, g, b) => {
  const { h, s, l } = toHslParts(r, g, b)
  return `hsl(${Math.round(h)}, ${Math.round(s * 100)}%, ${Math.round(l * 100)}%)`
}

function syncFromHex() {
  if (!rgbValue.value) return
  const { r, g, b } = rgbValue.value
  rgb.value = `rgb(${r}, ${g}, ${b})`
  hsl.value = toHslString(r, g, b)
}

function syncFromRgb() {
  const m = rgb.value.match(/(\d+)\D+(\d+)\D+(\d+)/)
  if (!m) return
  const r = clamp(Number(m[1]), 0, 255)
  const g = clamp(Number(m[2]), 0, 255)
  const b = clamp(Number(m[3]), 0, 255)
  hex.value = `#${[r, g, b].map((n) => n.toString(16).padStart(2, '0')).join('')}`
  hsl.value = toHslString(r, g, b)
}

function syncFromHsl() {
  const m = hsl.value.match(/(\d+)\D+(\d+)%\D+(\d+)%/)
  if (!m) return
  const h = Number(m[1]) / 360
  const s = Number(m[2]) / 100
  const l = Number(m[3]) / 100
  const k = (n) => (n + h * 12) % 12
  const a = s * Math.min(l, 1 - l)
  const f = (n) => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)))
  const [r, g, b] = [0, 8, 4].map((n) => Math.round(f(n) * 255))
  hex.value = `#${[r, g, b].map((x) => x.toString(16).padStart(2, '0')).join('')}`
  rgb.value = `rgb(${r}, ${g}, ${b})`
}

// 色阶：50% ~ 95% 亮度，9 档
const shades = computed(() => {
  if (!rgbValue.value) return []
  const { h, s } = toHslParts(rgbValue.value.r, rgbValue.value.g, rgbValue.value.b)
  const levels = [95, 88, 80, 72, 64, 56, 48, 40, 32]
  return levels.map((l) => {
    const k = (n) => (n + h / 30) % 12
    const a = s * Math.min(l / 100, 1 - l / 100)
    const f = (n) => l / 100 - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)))
    const to = (x) => Math.round(x * 255).toString(16).padStart(2, '0')
    const value = `#${to(f(0))}${to(f(8))}${to(f(4))}`
    return { l, value }
  })
})

const preview = computed(() => (rgbValue.value ? `#${hex.value.trim().replace(/^#/, '')}` : 'transparent'))

const PRESETS = ['#3eaf7c', '#2196f3', '#f26d6d', '#fb923c', '#a371f7', '#14b8a6', '#e91e63', '#f2c94c']

// 静态页面没有查询参数，挂载后再应用湖景色卡及分享链接的颜色。
const route = useRoute()
onMounted(() => {
  watch(() => route.query.hex, value => {
    if (typeof value !== 'string' || !/^[a-f\d]{6}$/i.test(value)) return
    hex.value = '#' + value
    syncFromHex()
  }, { immediate: true })
})
</script>

<template>
  <div class="tool-root">
    <div class="tool-color-preview" :style="{ background: preview }"></div>

    <div class="tool-palettes">
      <button
        v-for="p in PRESETS"
        :key="p"
        :style="{ background: p }"
        :aria-label="`使用颜色 ${p}`"
        :aria-pressed="preview.toLowerCase() === p"
        @click="hex = p; syncFromHex()"
      ></button>
    </div>

    <div class="tool-kv">
      <label class="tool-kv-row">
        <span class="tool-kv-key">HEX</span>
        <input v-model="hex" class="tool-input tool-input-mono tool-flex-1" placeholder="#3eaf7c" @input="syncFromHex" />
      </label>
      <label class="tool-kv-row">
        <span class="tool-kv-key">RGB</span>
        <input v-model="rgb" class="tool-input tool-input-mono tool-flex-1" placeholder="rgb(62, 175, 124)" @input="syncFromRgb" />
      </label>
      <label class="tool-kv-row">
        <span class="tool-kv-key">HSL</span>
        <input v-model="hsl" class="tool-input tool-input-mono tool-flex-1" placeholder="hsl(153, 48%, 46%)" @input="syncFromHsl" />
      </label>
    </div>

    <template v-if="rgbValue">
      <h4 class="tool-subtitle">同色系色阶（点击复制）</h4>
      <div class="tool-shades">
        <button
          v-for="shade in shades"
          :key="shade.l"
          class="shade"
          :style="{ background: shade.value }"
          :title="`${shade.value}（亮度 ${shade.l}%）`"
          @click="copy(shade.value)"
        ></button>
      </div>
      <div class="tool-color-values">
        <button type="button" class="tool-code" @click="copy(hex)">{{ hex }}</button>
        <button type="button" class="tool-code" @click="copy(rgb)">{{ rgb }}</button>
        <button type="button" class="tool-code" @click="copy(hsl)">{{ hsl }}</button>
      </div>
    </template>
    <p v-else class="tool-error" role="alert">HEX 格式不正确，支持 #rgb / #rrggbb</p>
    <div v-if="copied" class="tool-copied" role="status">已复制到剪贴板</div>
  </div>
</template>

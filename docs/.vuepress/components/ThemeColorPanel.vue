<script setup>
// 自定义主题色（注入到导航栏右上角「外观」弹层，与内置预设色点并列）
//
// theme-hope rc.112 的内置主题色切换器只支持预设色点，这里在它下方
// 追加一个原生取色器，支持任意颜色：
// - 按主题同款 HSL 算法推导浅色/深色两套 accent 变量，注入 <style>
// - 选择结果保存在 localStorage，刷新后恢复
// - 点内置预设圆点（含第一个「默认」圆点）会自动清除自定义样式，互不冲突
// - 桌面端注入 .vp-appearance-dropdown，移动端注入 .vp-appearance-wrapper

import { onBeforeUnmount, onMounted, ref, watch } from 'vue'

// 内置选择器使用的 localStorage key 与预设类名
const PRESET_KEY = 'VUEPRESS_THEME_COLOR'
const PRESET_CLASSES = ['theme-2', 'theme-3', 'theme-4', 'theme-5', 'theme-6']
// 自定义颜色使用的 localStorage key
const CUSTOM_KEY = 'VUEPRESS_THEME_COLOR_CUSTOM'

const customColor = ref('#3eaf7c')
// 注入目标（桌面外观弹层 + 移动端外观区域各一个锚点）
const targets = ref([])

let styleEl = null
let observer = null

function ensureStyleEl() {
  if (!styleEl) {
    styleEl = document.createElement('style')
    styleEl.dataset.themeColorCustom = ''
    document.head.appendChild(styleEl)
  }
  return styleEl
}

function hexToHsl(hex) {
  const r = parseInt(hex.slice(1, 3), 16) / 255
  const g = parseInt(hex.slice(3, 5), 16) / 255
  const b = parseInt(hex.slice(5, 7), 16) / 255
  const max = Math.max(r, g, b)
  const min = Math.min(r, g, b)
  const d = max - min
  let h = 0
  const l = (max + min) / 2
  let s = 0
  if (d !== 0) {
    s = (l > 0.5 ? d / (2 - max - min) : d / (max + min)) * 100
    if (max === r) h = (g - b) / d + (g < b ? 6 : 0)
    else if (max === g) h = (b - r) / d + 2
    else h = (r - g) / d + 4
    h *= 60
  }
  return { h, s, l: l * 100 }
}

function hslToHex(h, s, l) {
  s /= 100
  l /= 100
  const k = (n) => (n + h / 30) % 12
  const a = s * Math.min(l, 1 - l)
  const f = (n) => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)))
  const to = (x) =>
    Math.round(x * 255)
      .toString(16)
      .padStart(2, '0')
  return `#${to(f(0))}${to(f(8))}${to(f(4))}`
}

// 推导规则与 theme-hope 的 theme-color-picker.scss 保持一致：
// 浅色 accent L=35 / bg L=45 / hover L=50 / soft L=40 S=80 a=0.15
// 深色 accent L=55 / bg L=47.5 / hover L=45 / soft L=40 S=80 a=0.16
function applyCustom(hex) {
  const { h, s } = hexToHsl(hex)
  ensureStyleEl().textContent = `
:root {
  --vp-c-accent: ${hslToHex(h, s, 35)};
  --vp-c-accent-bg: ${hslToHex(h, s, 45)};
  --vp-c-accent-hover: ${hslToHex(h, s, 50)};
  --vp-c-accent-soft: hsl(${Math.round(h)}, 80%, 40%, 0.15);
}
[data-theme='dark'] {
  --vp-c-accent: ${hslToHex(h, s, 55)};
  --vp-c-accent-bg: ${hslToHex(h, s, 47.5)};
  --vp-c-accent-hover: ${hslToHex(h, s, 45)};
  --vp-c-accent-soft: hsl(${Math.round(h)}, 80%, 40%, 0.16);
}`
}

function clearCustom() {
  if (styleEl) styleEl.textContent = ''
  localStorage.removeItem(CUSTOM_KEY)
}

function chooseCustom(hex) {
  // 与内置选择器互斥：清掉预设类及其记忆
  for (const c of PRESET_CLASSES) document.documentElement.classList.remove(c)
  localStorage.removeItem(PRESET_KEY)
  applyCustom(hex)
  localStorage.setItem(CUSTOM_KEY, hex)
}

// 在外观弹层（桌面 / 移动各一处）里插入 Teleport 锚点，并排在预设色点区块之后
function injectAnchors() {
  const containers = document.querySelectorAll('.vp-appearance-dropdown, .vp-appearance-wrapper')
  containers.forEach((container) => {
    let anchor = container.querySelector('.theme-color-custom-anchor')
    const presetBlock = container.querySelector('.vp-theme-color:not(.theme-color-custom)')
    if (!anchor) {
      anchor = document.createElement('div')
      anchor.className = 'theme-color-custom-anchor'
      container.insertBefore(anchor, presetBlock ? presetBlock.nextSibling : container.firstChild)
    } else if (presetBlock && presetBlock.nextSibling !== anchor) {
      // 首次注入时内置「主题色」区块可能还没渲染，之后补上正确排序
      container.insertBefore(anchor, presetBlock.nextSibling)
    }
  })
  targets.value = [...document.querySelectorAll('.theme-color-custom-anchor')]
}

function observe() {
  observer = new MutationObserver(() => {
    injectAnchors()
    // 用户点了内置预设圆点（含默认圆点）时，清除自定义样式
    if (PRESET_CLASSES.some((c) => document.documentElement.classList.contains(c))) {
      clearCustom()
    }
  })
  // html class 变化（预设切换）+ 全页 DOM 变化（弹层首次渲染时补注入）
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] })
  observer.observe(document.body, { childList: true, subtree: true })
}

onMounted(() => {
  const saved = localStorage.getItem(CUSTOM_KEY)
  if (saved) {
    customColor.value = saved
    chooseCustom(saved)
  }
  injectAnchors()
  observe()
})

onBeforeUnmount(() => observer?.disconnect())

watch(customColor, (hex) => chooseCustom(hex))
</script>

<template>
  <Teleport v-for="(target, index) in targets" :key="index" :to="target">
    <div class="vp-theme-color theme-color-custom" aria-hidden="true">
      <span class="vp-theme-color-title">自定义颜色</span>
      <label class="theme-color-custom-input" :style="{ background: customColor }">
        <input v-model="customColor" type="color" tabindex="-1" />
      </label>
    </div>
  </Teleport>
</template>

<style scoped>
.theme-color-custom {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

.theme-color-custom-input {
  position: relative;

  display: inline-block;
  overflow: hidden;

  width: 15px;
  height: 15px;
  border: 1px solid var(--vp-c-border);
  border-radius: 2px;

  cursor: pointer;

  input[type='color'] {
    position: absolute;
    inset: -4px;

    width: 24px;
    height: 24px;
    padding: 0;
    border: none;
    margin: 0;

    opacity: 0;

    cursor: pointer;
  }
}
</style>

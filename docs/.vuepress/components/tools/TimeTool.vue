<script setup>
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { useCopy } from './useCopy.js'

const now = ref(Date.now())
let timer = null
onMounted(() => {
  timer = setInterval(() => (now.value = Date.now()), 1000)
})
onBeforeUnmount(() => clearInterval(timer))

const { copied, copy } = useCopy()

// 时间戳 -> 日期
const tsInput = ref('')
const tsResult = computed(() => {
  const raw = tsInput.value.trim()
  if (!raw || !/^\d+$/.test(raw)) return null
  const num = BigInt(raw)
  // 13 位按毫秒，10 位按秒，其余按位数推断
  const ms = raw.length <= 10 ? num * 1000n : num
  const d = new Date(Number(ms))
  if (Number.isNaN(d.getTime())) return null
  return {
    date: d.toLocaleString(),
    iso: d.toISOString(),
    ms: ms.toString(),
    seconds: (ms / 1000n).toString(),
  }
})

// 日期 -> 时间戳
const dateInput = ref('')
const dateResult = computed(() => {
  if (!dateInput.value) return null
  const d = new Date(dateInput.value)
  if (Number.isNaN(d.getTime())) return null
  return { ms: d.getTime(), seconds: Math.floor(d.getTime() / 1000) }
})

function fillNow(unit) {
  tsInput.value = unit === 's' ? String(Math.floor(now.value / 1000)) : String(now.value)
}
</script>

<template>
  <div class="tool-root">
    <div class="tool-kv">
      <div class="tool-kv-row">
        <span class="tool-kv-key">当前时间戳（秒）</span>
        <code class="tool-code" @click="copy(Math.floor(now / 1000))">{{ Math.floor(now / 1000) }}</code>
        <button class="tool-btn-ghost" style="padding: 0.15rem 0.5rem; font-size: 0.75rem" @click="fillNow('s')">填入</button>
      </div>
      <div class="tool-kv-row">
        <span class="tool-kv-key">当前时间戳（毫秒）</span>
        <code class="tool-code" @click="copy(now)">{{ now }}</code>
        <button class="tool-btn-ghost" style="padding: 0.15rem 0.5rem; font-size: 0.75rem" @click="fillNow('ms')">填入</button>
      </div>
      <div class="tool-kv-row">
        <span class="tool-kv-key">当前时间</span>
        <span class="tool-tip">{{ new Date(now).toLocaleString() }}</span>
      </div>
    </div>

    <h4 class="tool-subtitle">时间戳 → 日期</h4>
    <input v-model="tsInput" class="tool-input tool-input-mono" placeholder="输入时间戳，如 1735689600 或 1735689600000（按位数自动识别秒/毫秒）" />
    <div v-if="tsResult" class="tool-kv">
      <div class="tool-kv-row">
        <span class="tool-kv-key">本地时间</span>
        <span>{{ tsResult.date }}</span>
      </div>
      <div class="tool-kv-row">
        <span class="tool-kv-key">UTC（ISO 8601）</span>
        <span class="tool-input-mono" style="font-size: 0.82rem">{{ tsResult.iso }}</span>
      </div>
      <div class="tool-kv-row">
        <span class="tool-kv-key">毫秒时间戳</span>
        <code class="tool-code" @click="copy(tsResult.ms)">{{ tsResult.ms }}</code>
      </div>
      <div class="tool-kv-row">
        <span class="tool-kv-key">秒时间戳</span>
        <code class="tool-code" @click="copy(tsResult.seconds)">{{ tsResult.seconds }}</code>
      </div>
    </div>

    <h4 class="tool-subtitle">日期 → 时间戳</h4>
    <input v-model="dateInput" class="tool-input" type="datetime-local" step="1" />
    <div v-if="dateResult" class="tool-kv">
      <div class="tool-kv-row">
        <span class="tool-kv-key">毫秒时间戳</span>
        <code class="tool-code" @click="copy(dateResult.ms)">{{ dateResult.ms }}</code>
      </div>
      <div class="tool-kv-row">
        <span class="tool-kv-key">秒时间戳</span>
        <code class="tool-code" @click="copy(dateResult.seconds)">{{ dateResult.seconds }}</code>
      </div>
    </div>
    <div v-if="copied" class="tool-copied">已复制到剪贴板</div>
  </div>
</template>

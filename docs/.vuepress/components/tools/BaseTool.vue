<script setup>
import { computed, ref } from 'vue'
import { useCopy } from './useCopy.js'

const { copied, copy } = useCopy()

const input = ref('')
const fromBase = ref(10)

const result = computed(() => {
  const raw = input.value.trim().toLowerCase()
  if (!raw) return null
  const clean = raw.replace(/^0[box]/, '')
  if (!/^[0-9a-f]+$/.test(clean)) return { error: '包含非法字符' }
  const num = BigInt(`0${fromBase.value === 8 ? 'o' : fromBase.value === 16 ? 'x' : ''}${clean}`)
  const bin = num.toString(2)
  return {
    bin,
    binGrouped: bin.replace(/\B(?=(\d{4})+(?!\d))/g, ' '),
    oct: num.toString(8),
    dec: num.toString(10),
    hex: num.toString(16),
  }
})
</script>

<template>
  <div class="tool-root">
    <div class="tool-row">
      <select v-model.number="fromBase" aria-label="输入进制" class="tool-select">
        <option :value="2">二进制</option>
        <option :value="8">八进制</option>
        <option :value="10">十进制</option>
        <option :value="16">十六进制</option>
      </select>
      <input v-model="input" aria-label="待转换的数值" class="tool-input tool-input-mono tool-flex-1" placeholder="输入数值，可带 0b/0o/0x 前缀" />
      <button class="tool-btn-ghost" @click="input = ''">清空</button>
    </div>
    <p v-if="result?.error" class="tool-error" role="alert">{{ result.error }}</p>
    <div v-else-if="result" class="tool-kv">
      <div class="tool-kv-row">
        <span class="tool-kv-key">二进制</span>
        <button type="button" class="tool-code tool-kv-value" @click="copy(result.bin)">{{ result.binGrouped }}</button>
      </div>
      <div class="tool-kv-row">
        <span class="tool-kv-key">八进制</span>
        <button type="button" class="tool-code tool-kv-value" @click="copy(result.oct)">{{ result.oct }}</button>
      </div>
      <div class="tool-kv-row">
        <span class="tool-kv-key">十进制</span>
        <button type="button" class="tool-code tool-kv-value" @click="copy(result.dec)">{{ result.dec }}</button>
      </div>
      <div class="tool-kv-row">
        <span class="tool-kv-key">十六进制</span>
        <button type="button" class="tool-code tool-kv-value" @click="copy(result.hex)">{{ result.hex }}</button>
      </div>
    </div>
    <p class="tool-tip">基于 BigInt，支持任意大的整数；点击结果复制，二进制按 4 位分组显示。</p>
    <div v-if="copied" class="tool-copied" role="status">已复制到剪贴板</div>
  </div>
</template>

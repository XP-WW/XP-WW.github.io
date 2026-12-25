<script setup>
import { computed, ref } from 'vue'
import { useCopy } from './useCopy.js'

const input = ref('')
const output = ref('')
const error = ref('')
const indent = ref(2)
const sortKeys = ref(false)
const { copied, copy } = useCopy()

const SAMPLE = '{"name":"苏禾","age":23,"skills":["Vue","Node","Go"],"blog":"https://blog.xpww.cn","vip":true,"address":null}'

function normalize(value) {
  if (sortKeys.value && value !== null && typeof value === 'object' && !Array.isArray(value)) {
    return Object.keys(value)
      .sort()
      .reduce((acc, k) => {
        acc[k] = normalize(value[k])
        return acc
      }, {})
  }
  if (Array.isArray(value)) return value.map(normalize)
  return value
}

function run(mode) {
  error.value = ''
  output.value = ''
  if (!input.value.trim()) {
    error.value = '请输入要处理的 JSON'
    return
  }
  try {
    const obj = normalize(JSON.parse(input.value))
    output.value = mode === 'min' ? JSON.stringify(obj) : JSON.stringify(obj, null, indent.value)
  } catch (e) {
    error.value = `JSON 解析失败：${e.message}`
  }
}

const stats = computed(() => {
  if (!output.value) return ''
  let count
  try {
    count = Object.keys(JSON.parse(output.value)).length
  } catch {
    return ''
  }
  return `${output.value.length} 字符 · 顶层 ${count} 个键`
})

function loadSample() {
  input.value = SAMPLE
  error.value = ''
  run('format')
}

function clearAll() {
  input.value = ''
  output.value = ''
  error.value = ''
}
</script>

<template>
  <div class="tool-root">
    <div class="tool-row">
      <label class="tool-field-inline">
        缩进
        <select v-model.number="indent" class="tool-select">
          <option :value="2">2 空格</option>
          <option :value="4">4 空格</option>
          <option :value="'\t'">Tab</option>
        </select>
      </label>
      <label class="tool-check">
        <input v-model="sortKeys" type="checkbox" /> 按键名排序
      </label>
      <button class="tool-btn" @click="run('format')">格式化</button>
      <button class="tool-btn" @click="run('min')">压缩</button>
      <button class="tool-btn-ghost" @click="loadSample">填入示例</button>
      <button class="tool-btn-ghost" @click="clearAll">清空</button>
    </div>

    <div class="tool-panes">
      <div class="tool-pane">
        <span class="tool-pane-label">输入 JSON</span>
        <textarea v-model="input" class="tool-textarea" rows="14" spellcheck="false" placeholder='粘贴 JSON，例如：{"name":"苏禾","tags":["blog","dev"]}'></textarea>
      </div>
      <div class="tool-pane">
        <span class="tool-pane-label">
          输出
          <template v-if="output">
            <button class="tool-btn-ghost" style="padding: 0.15rem 0.5rem; font-size: 0.75rem" @click="copy(output)">复制</button>
          </template>
        </span>
        <pre v-if="output" class="tool-output" style="flex: 1">{{ output }}</pre>
        <p v-else-if="error" class="tool-error">{{ error }}</p>
        <p v-else class="tool-tip" style="padding: 2rem 0; text-align: center">结果会显示在这里</p>
      </div>
    </div>

    <p v-if="error && output === ''" class="tool-error">{{ error }}</p>
    <p v-if="stats" class="tool-tip">{{ stats }}</p>
    <div v-if="copied" class="tool-copied">已复制到剪贴板</div>
  </div>
</template>

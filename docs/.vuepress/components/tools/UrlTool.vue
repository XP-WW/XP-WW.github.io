<script setup>
import { computed, ref } from 'vue'
import { useCopy } from './useCopy.js'

const input = ref('')
const output = ref('')
const error = ref('')
const mode = ref('component') // component | uri | all
const { copied, copy } = useCopy()

const MODES = {
  component: { label: 'encodeURIComponent（推荐）', encode: encodeURIComponent, decode: decodeURIComponent },
  uri: { label: 'encodeURI（保留 : / ? # & =）', encode: encodeURI, decode: decodeURI },
  all: { label: '全量编码（空格 → %20）', encode: (s) => encodeURIComponent(s).replace(/%20/g, '%20'), decode: decodeURIComponent },
}

function runEncode() {
  error.value = ''
  output.value = ''
  try {
    output.value = MODES[mode.value].encode(input.value)
  } catch (e) {
    error.value = `编码失败：${e.message}`
  }
}

function runDecode() {
  error.value = ''
  output.value = ''
  try {
    output.value = MODES[mode.value].decode(input.value.trim())
  } catch {
    error.value = '解码失败：不是合法的 URL 编码（% 需成对且后跟两位十六进制）'
  }
}

// URL 参数解析
const urlInput = ref('')
const params = computed(() => {
  const raw = urlInput.value.trim()
  if (!raw) return []
  try {
    const query = raw.includes('?') ? raw.slice(raw.indexOf('?') + 1) : raw
    return [...new URLSearchParams(query).entries()].map(([key, value]) => ({ key, value }))
  } catch {
    return []
  }
})

function swap() {
  if (output.value) {
    input.value = output.value
    output.value = ''
    error.value = ''
  }
}
</script>

<template>
  <div class="tool-root">
    <div class="tool-row">
      <select v-model="mode" class="tool-select" aria-label="编码方式">
        <option value="component">{{ MODES.component.label }}</option>
        <option value="uri">{{ MODES.uri.label }}</option>
      </select>
      <div class="tool-actions">
        <button class="tool-btn" @click="runEncode">编码 →</button>
        <button class="tool-btn" @click="runDecode">← 解码</button>
        <button class="tool-btn-ghost" :disabled="!output" @click="swap">结果移到输入</button>
        <button class="tool-btn-ghost" @click="input = ''; output = ''; error = ''">清空</button>
      </div>
    </div>

    <div class="tool-panes">
      <div class="tool-pane">
        <span class="tool-pane-label">输入</span>
        <textarea v-model="input" aria-label="文本或 URL" class="tool-textarea tool-input-mono" rows="8" spellcheck="false" placeholder="输入文本或已编码内容，如：https://blog.xpww.cn/?q=苏禾&lang=zh"></textarea>
      </div>
      <div class="tool-pane">
        <span class="tool-pane-label">
          输出
          <button v-if="output" class="tool-btn-ghost tool-btn-small" @click="copy(output)">复制</button>
        </span>
        <textarea v-if="output" v-model="output" aria-label="输出" class="tool-textarea tool-input-mono" rows="8" spellcheck="false" readonly></textarea>
        <p v-else-if="error" class="tool-error" role="alert">{{ error }}</p>
        <p v-else class="tool-empty">结果会显示在这里</p>
      </div>
    </div>

    <h4 class="tool-subtitle">URL 查询参数解析</h4>
    <input v-model="urlInput" aria-label="待解析的 URL 或查询参数" class="tool-input" placeholder="粘贴完整 URL 或 ?a=1&b=2 参数串" />
    <table v-if="params.length" class="tool-table">
      <thead>
        <tr><th>参数</th><th>值</th><th></th></tr>
      </thead>
      <tbody>
        <tr v-for="(p, i) in params" :key="i">
          <td>{{ p.key }}</td>
          <td>{{ p.value }}</td>
          <td><button class="tool-btn-ghost tool-btn-small" @click="copy(`${p.key}=${p.value}`)">复制</button></td>
        </tr>
      </tbody>
    </table>
    <p v-else-if="urlInput.trim()" class="tool-tip">没有解析到参数</p>
    <div v-if="copied" class="tool-copied" role="status">已复制到剪贴板</div>
  </div>
</template>

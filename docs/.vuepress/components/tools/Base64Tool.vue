<script setup>
import { computed, ref } from 'vue'
import { useCopy } from './useCopy.js'

const mode = ref('text') // text | image
const input = ref('')
const output = ref('')
const error = ref('')
const urlSafe = ref(false)
const imgPreview = ref('')
const fileData = ref('')
const fileOutput = computed(() => applyUrlSafe(fileData.value.split(',')[1] || ''))
const { copied, copy } = useCopy()

// UTF-8 安全：中文先转字节再进 btoa
function bytesToB64(bytes) {
  let bin = ''
  const CHUNK = 0x8000
  for (let i = 0; i < bytes.length; i += CHUNK) {
    bin += String.fromCharCode(...bytes.subarray(i, i + CHUNK))
  }
  return btoa(bin)
}

function applyUrlSafe(b64) {
  return urlSafe.value ? b64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '') : b64
}

function runEncode() {
  error.value = ''
  output.value = ''
  imgPreview.value = ''
  try {
    output.value = applyUrlSafe(bytesToB64(new TextEncoder().encode(input.value)))
  } catch (e) {
    error.value = `编码失败：${e.message}`
  }
}

function runDecode() {
  error.value = ''
  output.value = ''
  imgPreview.value = ''
  try {
    let b64 = input.value.trim().replace(/-/g, '+').replace(/_/g, '/')
    b64 += '='.repeat((4 - (b64.length % 4)) % 4)
    const bin = atob(b64)
    const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0))
    // 图片嗅探
    if (bytes[0] === 0xff && bytes[1] === 0xd8) {
      imgPreview.value = `data:image/jpeg;base64,${b64}`
      return
    }
    if (bytes[0] === 0x89 && bytes[1] === 0x50) {
      imgPreview.value = `data:image/png;base64,${b64}`
      return
    }
    if (bytes[0] === 0x47 && bytes[1] === 0x49) {
      imgPreview.value = `data:image/gif;base64,${b64}`
      return
    }
    if (bytes[0] === 0x52 && bytes[1] === 0x49) {
      imgPreview.value = `data:image/webp;base64,${b64}`
      return
    }
    output.value = new TextDecoder().decode(bytes)
  } catch {
    error.value = '解码失败：不是合法的 Base64 字符串'
  }
}

function onFileChange(event) {
  const file = event.target.files?.[0]
  if (!file) return
  const reader = new FileReader()
  reader.onload = () => {
    fileData.value = reader.result
  }
  reader.readAsDataURL(file)
  event.target.value = ''
}

function swap() {
  if (output.value) {
    input.value = output.value
    output.value = ''
    imgPreview.value = ''
    error.value = ''
  }
}
</script>

<template>
  <div class="tool-root">
    <div class="tool-row">
      <button class="tool-btn-ghost" :aria-pressed="mode === 'text'" @click="mode = 'text'">文本</button>
      <button class="tool-btn-ghost" :aria-pressed="mode === 'image'" @click="mode = 'image'">图片 / 文件</button>
      <label class="tool-check">
        <input v-model="urlSafe" type="checkbox" /> URL 安全格式（+ / → - _，去 padding）
      </label>
    </div>

    <!-- 文本模式 -->
    <template v-if="mode === 'text'">
      <div class="tool-actions">
        <button class="tool-btn" @click="runEncode">编码 →</button>
        <button class="tool-btn" @click="runDecode">← 解码</button>
        <button class="tool-btn-ghost" :disabled="!output" @click="swap">结果移到输入</button>
        <button class="tool-btn-ghost" @click="input = ''; output = ''; imgPreview = ''; error = ''">清空</button>
      </div>
      <div class="tool-panes">
        <div class="tool-pane">
          <span class="tool-pane-label">输入</span>
          <textarea v-model="input" aria-label="文本或 Base64" class="tool-textarea tool-input-mono" rows="10" spellcheck="false" placeholder="输入文本或 Base64（支持中文）"></textarea>
        </div>
        <div class="tool-pane">
          <span class="tool-pane-label">
            输出
            <button v-if="output" class="tool-btn-ghost tool-btn-small" @click="copy(output)">复制</button>
          </span>
          <img v-if="imgPreview" :src="imgPreview" alt="解码出的图片" />
          <textarea v-else-if="output" v-model="output" aria-label="输出" class="tool-textarea tool-input-mono" rows="10" spellcheck="false" readonly></textarea>
          <p v-else-if="error" class="tool-error" role="alert">{{ error }}</p>
          <p v-else class="tool-empty">结果会显示在这里</p>
        </div>
      </div>
    </template>

    <!-- 图片模式 -->
    <template v-else>
      <div class="tool-row">
        <input type="file" aria-label="选择要编码的文件" @change="onFileChange" />
        <button class="tool-btn-ghost" @click="copy(fileOutput)" :disabled="!fileOutput">复制 Base64</button>
        <button v-if="fileData" class="tool-btn-ghost" @click="fileData = ''">清空</button>
      </div>
      <p class="tool-tip">选择文件后自动转为 Base64。图片可在此预览。</p>
      <div class="tool-panes" v-if="fileData">
        <div class="tool-pane">
          <span class="tool-pane-label">预览</span>
          <img v-if="fileData.startsWith('data:image/')" :src="fileData" alt="文件预览" />
          <p v-else class="tool-empty">仅支持图片预览</p>
        </div>
        <div class="tool-pane">
          <span class="tool-pane-label">Base64</span>
          <textarea :value="fileOutput" class="tool-textarea tool-input-mono" aria-label="Base64 输出" rows="10" spellcheck="false" readonly></textarea>
        </div>
      </div>
    </template>
    <div v-if="copied" class="tool-copied" role="status">已复制到剪贴板</div>
  </div>
</template>

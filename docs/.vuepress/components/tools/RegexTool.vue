<script setup>
import { computed, ref } from 'vue'
import { useCopy } from './useCopy.js'

const { copied, copy } = useCopy()

const pattern = ref('')
const flags = ref({ g: true, i: false, m: false, s: false })
const testText = ref('')
const replaceWith = ref('')
const error = ref('')

const regex = computed(() => {
  error.value = ''
  const raw = pattern.value
  if (!raw) return null
  let source = raw
  let explicitFlags = ''
  const m = raw.match(/^\/(.+)\/([a-z]*)$/s)
  if (m) {
    source = m[1]
    explicitFlags = m[2]
  }
  const merged = explicitFlags || Object.entries(flags.value).filter(([, v]) => v).map(([k]) => k).join('')
  try {
    return new RegExp(source, merged)
  } catch (e) {
    error.value = `正则无效：${e.message}`
    return null
  }
})

const matches = computed(() => {
  if (!regex.value || !testText.value) return []
  const re = regex.value
  const globalRe = new RegExp(re.source, re.flags.includes('g') ? re.flags : re.flags + 'g')
  const list = []
  for (const match of testText.value.matchAll(globalRe)) {
    if (match[0] === '') break
    list.push({ index: match.index, text: match[0], groups: match.slice(1) })
    if (list.length >= 200) break
  }
  return list
})

const segments = computed(() => {
  if (!regex.value || !testText.value) return []
  const text = testText.value
  const parts = []
  let last = 0
  for (const m of matches.value) {
    if (m.index > last) parts.push({ text: text.slice(last, m.index), hit: false })
    parts.push({ text: m.text, hit: true })
    last = m.index + m.text.length
  }
  if (last < text.length) parts.push({ text: text.slice(last), hit: false })
  return parts
})

const replaced = computed(() => {
  if (!regex.value || !testText.value || !replaceWith.value) return ''
  try {
    const re = regex.value
    const globalRe = new RegExp(re.source, re.flags.includes('g') ? re.flags : re.flags + 'g')
    return testText.value.replace(globalRe, replaceWith.value)
  } catch {
    return ''
  }
})

function loadSample() {
  pattern.value = '\\b\\w+@(\\w+)\\.(\\w+)\\b'
  testText.value = '我的邮箱是 suhe@example.com，备用邮箱 test123@mail.org。'
  replaceWith.value = '[邮箱已隐藏]'
}
</script>

<template>
  <div class="tool-root">
    <div class="tool-row">
      <button class="tool-btn-ghost" @click="loadSample">填入示例</button>
      <button class="tool-btn-ghost" @click="pattern = ''; testText = ''; replaceWith = ''; error = ''">清空</button>
    </div>

    <div class="tool-row">
      <span class="tool-field-inline" style="font-family: ui-monospace, monospace">/</span>
      <input
        v-model="pattern"
        class="tool-input tool-input-mono tool-flex-1"
        placeholder="正则表达式，如 \b\w+@\w+\.\w+\b"
        spellcheck="false"
      />
      <span class="tool-field-inline" style="font-family: ui-monospace, monospace">/</span>
      <label v-for="(on, flag) in flags" :key="flag" class="tool-check">
        <input v-model="flags[flag]" type="checkbox" /> {{ flag }}
      </label>
    </div>
    <p v-if="error" class="tool-error">{{ error }}</p>

    <div class="tool-panes">
      <div class="tool-pane">
        <span class="tool-pane-label">测试文本（{{ testText.length }} 字符）</span>
        <textarea v-model="testText" class="tool-textarea" rows="8" spellcheck="false" placeholder="输入要测试的文本"></textarea>
      </div>
      <div class="tool-pane">
        <span class="tool-pane-label">
          匹配结果
          <template v-if="matches.length">共 {{ matches.length }} 处</template>
        </span>
        <div v-if="segments.length" class="tool-highlight" style="flex: 1">
          <template v-for="(seg, i) in segments" :key="i">
            <span v-if="!seg.hit">{{ seg.text }}</span>
            <span v-else class="tool-hit">{{ seg.text }}</span>
          </template>
        </div>
        <p v-else class="tool-tip" style="padding: 2rem 0; text-align: center">高亮结果会显示在这里</p>
      </div>
    </div>

    <template v-if="matches.length">
      <h4 class="tool-subtitle">匹配明细</h4>
      <table class="tool-table">
        <thead>
          <tr><th>#</th><th>位置</th><th>匹配</th><th>捕获组</th></tr>
        </thead>
        <tbody>
          <tr v-for="(m, i) in matches" :key="i">
            <td>{{ i + 1 }}</td>
            <td>{{ m.index }}</td>
            <td>{{ m.text }}</td>
            <td>{{ m.groups.some((g) => g !== undefined) ? m.groups.map((g, j) => `$${j + 1}=${JSON.stringify(g)}`).join(' ') : '—' }}</td>
          </tr>
        </tbody>
      </table>
    </template>

    <h4 class="tool-subtitle">替换测试</h4>
    <div class="tool-row">
      <input v-model="replaceWith" class="tool-input tool-flex-1" placeholder="替换为（支持 $1 $& 等占位符）" spellcheck="false" />
      <button v-if="replaced" class="tool-btn-ghost" style="padding: 0.15rem 0.5rem; font-size: 0.75rem" @click="copy(replaced)">复制结果</button>
    </div>
    <pre v-if="replaced" class="tool-output">{{ replaced }}</pre>
    <div v-if="copied" class="tool-copied">已复制到剪贴板</div>
  </div>
</template>

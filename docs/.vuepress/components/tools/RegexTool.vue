<script setup>
import { computed, ref } from 'vue'
import { useCopy } from './useCopy.js'

const { copied, copy } = useCopy()

const pattern = ref('')
const flags = ref({ g: true, i: false, m: false, s: false })
const testText = ref('')
const replaceWith = ref('')
const limit = 200
const literal = computed(() => pattern.value.match(/^\/(.+)\/([a-z]*)$/s))
const activeFlags = computed(() => literal.value?.[2] ?? Object.keys(flags.value).filter(k => flags.value[k]).join(''))

function setFlag(flag, checked) {
  if (!literal.value) {
    flags.value[flag] = checked
    return
  }
  // 粘贴 /表达式/flags 后，勾选框与末尾的标志保持同步。
  const next = checked ? activeFlags.value + flag : activeFlags.value.replaceAll(flag, '')
  pattern.value = `/${literal.value[1]}/${next}`
}

const regex = computed(() => {
  if (!pattern.value) return {}
  try {
    return { re: new RegExp(literal.value?.[1] ?? pattern.value, activeFlags.value) }
  } catch (e) {
    return { error: `正则无效：${e.message}` }
  }
})

const matches = computed(() => {
  const { re } = regex.value
  const items = []
  if (!re) return { items }
  // matchAll 会在零宽匹配后自动前进。只多读一项来判断结果是否被截断。
  const results = re.global ? testText.value.matchAll(re) : [new RegExp(re).exec(testText.value)]
  for (const match of results) {
    if (!match) break
    if (items.length === limit) return { items, truncated: true }
    items.push({ index: match.index, text: match[0], groups: match.slice(1) })
  }
  return { items }
})

const segments = computed(() => {
  if (!regex.value.re) return []
  const text = testText.value
  const parts = []
  let last = 0
  for (const m of matches.value.items) {
    if (m.index > last) parts.push({ text: text.slice(last, m.index), hit: false })
    parts.push({ text: m.text, hit: true })
    last = m.index + m.text.length
  }
  if (last < text.length) parts.push({ text: text.slice(last), hit: false })
  return parts
})

const replaced = computed(() => {
  if (!regex.value.re || !replaceWith.value) return ''
  try {
    return testText.value.replace(new RegExp(regex.value.re), replaceWith.value)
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
      <button class="tool-btn-ghost" @click="pattern = ''; testText = ''; replaceWith = ''">清空</button>
    </div>

    <div class="tool-row">
      <div class="tool-pattern">
        /
        <input
          v-model="pattern"
          class="tool-input tool-input-mono"
          aria-label="正则表达式"
          placeholder="正则表达式，如 \b\w+@\w+\.\w+\b"
          spellcheck="false"
        />
        /
      </div>
      <label v-for="flag in Object.keys(flags)" :key="flag" class="tool-check">
        <input type="checkbox" :checked="activeFlags.includes(flag)" @change="setFlag(flag, $event.target.checked)" /> {{ flag }}
      </label>
    </div>
    <p v-if="regex.error" class="tool-error" role="alert">{{ regex.error }}</p>

    <div class="tool-panes">
      <div class="tool-pane">
        <span class="tool-pane-label">测试文本（{{ testText.length }} 字符）</span>
        <textarea v-model="testText" aria-label="测试文本" class="tool-textarea" rows="8" spellcheck="false" placeholder="输入要测试的文本"></textarea>
      </div>
      <div class="tool-pane">
        <span class="tool-pane-label">
          匹配结果
          <span v-if="matches.truncated">仅展示前 {{ limit }} 处</span>
          <span v-else-if="regex.re">共 {{ matches.items.length }} 处</span>
        </span>
        <div v-if="segments.length" class="tool-highlight">
          <template v-for="(seg, i) in segments" :key="i">
            <span v-if="!seg.hit">{{ seg.text }}</span>
            <span v-else-if="!seg.text" class="tool-hit" title="零宽匹配" aria-label="零宽匹配">│</span>
            <span v-else class="tool-hit">{{ seg.text }}</span>
          </template>
        </div>
        <p v-else class="tool-empty">高亮结果会显示在这里</p>
      </div>
    </div>

    <template v-if="matches.items.length">
      <h4 class="tool-subtitle">匹配明细</h4>
      <table class="tool-table">
        <thead>
          <tr><th>#</th><th>位置</th><th>匹配</th><th>捕获组</th></tr>
        </thead>
        <tbody>
          <tr v-for="(m, i) in matches.items" :key="i">
            <td>{{ i + 1 }}</td>
            <td>{{ m.index }}</td>
            <td>{{ m.text || '零宽匹配' }}</td>
            <td>{{ m.groups.some((g) => g !== undefined) ? m.groups.map((g, j) => `$${j + 1}=${JSON.stringify(g)}`).join(' ') : '—' }}</td>
          </tr>
        </tbody>
      </table>
    </template>

    <h4 class="tool-subtitle">替换测试</h4>
    <div class="tool-row">
      <input v-model="replaceWith" aria-label="替换文本" class="tool-input tool-flex-1" placeholder="替换为（支持 $1 $& 等占位符）" spellcheck="false" />
      <button v-if="replaced" class="tool-btn-ghost tool-btn-small" @click="copy(replaced)">复制结果</button>
    </div>
    <pre v-if="replaced" class="tool-output">{{ replaced }}</pre>
    <div v-if="copied" class="tool-copied" role="status">已复制到剪贴板</div>
  </div>
</template>

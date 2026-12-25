<script setup>
import { computed, ref } from 'vue'
import { useCopy } from './useCopy.js'

const { copied, copy } = useCopy()

const input = ref('')
const output = ref('')

function toEscape() {
  output.value = [...input.value]
    .map((ch) => {
      const code = ch.codePointAt(0)
      return code > 127 ? `\\u${code.toString(16).padStart(4, '0')}` : ch
    })
    .join('')
}

function fromEscape() {
  output.value = input.value.replace(/\\u([0-9a-fA-F]{4})/g, (_, hex) =>
    String.fromCodePoint(parseInt(hex, 16)),
  )
}

// 字符明细表
const charTable = computed(() => {
  if (!input.value) return []
  return [...input.value].slice(0, 50).map((ch) => {
    const code = ch.codePointAt(0)
    const utf8 = new TextEncoder().encode(ch)
    return {
      ch,
      code: `U+${code.toString(16).toUpperCase().padStart(4, '0')}`,
      dec: code,
      utf8: [...utf8].map((b) => b.toString(16).padStart(2, '0')).join(' '),
    }
  })
})
</script>

<template>
  <div class="tool-root">
    <div class="tool-row">
      <button class="tool-btn" @click="toEscape">中文 → \uXXXX</button>
      <button class="tool-btn" @click="fromEscape">\uXXXX → 中文</button>
      <button class="tool-btn-ghost" @click="input = ''; output = ''">清空</button>
    </div>
    <div class="tool-panes">
      <div class="tool-pane">
        <span class="tool-pane-label">输入</span>
        <textarea v-model="input" class="tool-textarea" rows="8" spellcheck="false" placeholder="输入中文或 \uXXXX 转义串"></textarea>
      </div>
      <div class="tool-pane">
        <span class="tool-pane-label">
          输出
          <button v-if="output" class="tool-btn-ghost" style="padding: 0.15rem 0.5rem; font-size: 0.75rem" @click="copy(output)">复制</button>
        </span>
        <textarea v-if="output" v-model="output" class="tool-textarea tool-input-mono" rows="8" spellcheck="false" readonly></textarea>
        <p v-else class="tool-tip" style="padding: 2rem 0; text-align: center">结果会显示在这里</p>
      </div>
    </div>

    <template v-if="charTable.length">
      <h4 class="tool-subtitle">字符明细（前 50 个字符）</h4>
      <table class="tool-table">
        <thead>
          <tr><th>字符</th><th>码点</th><th>十进制</th><th>UTF-8 字节</th></tr>
        </thead>
        <tbody>
          <tr v-for="(row, i) in charTable" :key="i">
            <td>{{ row.ch }}</td>
            <td>{{ row.code }}</td>
            <td>{{ row.dec }}</td>
            <td class="tool-input-mono">{{ row.utf8 }}</td>
          </tr>
        </tbody>
      </table>
    </template>
    <div v-if="copied" class="tool-copied">已复制到剪贴板</div>
  </div>
</template>

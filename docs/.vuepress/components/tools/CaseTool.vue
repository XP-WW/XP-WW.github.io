<script setup>
import { computed, ref } from 'vue'
import { useCopy } from './useCopy.js'

const { copied, copy } = useCopy()

const input = ref('')

const words = computed(() => {
  return input.value
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .split(/[^a-zA-Z0-9]+/)
    .filter(Boolean)
    .map((w) => w.toLowerCase())
})

const cap = (w) => w.charAt(0).toUpperCase() + w.slice(1)

const variants = computed(() => {
  const ws = words.value
  if (!ws.length) return []
  return [
    { name: '驼峰 camelCase', value: ws.map((w, i) => (i ? cap(w) : w)).join('') },
    { name: '帕斯卡 PascalCase', value: ws.map(cap).join('') },
    { name: '下划线 snake_case', value: ws.join('_') },
    { name: '短横线 kebab-case', value: ws.join('-') },
    { name: '常量 CONSTANT_CASE', value: ws.join('_').toUpperCase() },
    { name: '全部小写', value: ws.join(' ') },
    { name: '全部大写', value: ws.join(' ').toUpperCase() },
  ]
})
</script>

<template>
  <div class="tool-root">
    <div class="tool-pane">
      <span class="tool-pane-label">输入任意文本（自动拆词）</span>
      <input v-model="input" aria-label="待拆词的文本" class="tool-input" placeholder="如：hello world / helloWorld / HELLO_WORLD / hello-world" />
    </div>
    <p v-if="words.length" class="tool-tip">识别到 {{ words.length }} 个词：{{ words.join(' · ') }}</p>
    <div v-if="variants.length" class="tool-kv">
      <div v-for="v in variants" :key="v.name" class="tool-kv-row">
        <span class="tool-kv-key">{{ v.name }}</span>
        <button type="button" class="tool-code tool-kv-value" @click="copy(v.value)">{{ v.value }}</button>
      </div>
    </div>
    <p class="tool-tip">拆词规则：非字母数字字符切分 + 驼峰边界切分；点击结果复制。</p>
    <div v-if="copied" class="tool-copied" role="status">已复制到剪贴板</div>
  </div>
</template>

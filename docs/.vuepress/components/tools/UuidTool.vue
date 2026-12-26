<script setup>
import { computed, ref } from 'vue'
import { useCopy } from './useCopy.js'

const { copied, copy } = useCopy()

// ---------- UUID v4 ----------

function uuidv4() {
  const bytes = crypto.getRandomValues(new Uint8Array(16))
  bytes[6] = (bytes[6] & 0x0f) | 0x40
  bytes[8] = (bytes[8] & 0x3f) | 0x80
  const hex = [...bytes].map((b) => b.toString(16).padStart(2, '0'))
  return `${hex.slice(0, 4).join('')}-${hex.slice(4, 6).join('')}-${hex.slice(6, 8).join('')}-${hex.slice(8, 10).join('')}-${hex.slice(10).join('')}`
}

const uuidCount = ref(10)
const uuidUpper = ref(false)
const uuidNoHyphen = ref(false)
const uuids = ref([])

function genUuids() {
  const list = Array.from({ length: Math.min(Math.max(uuidCount.value, 1), 200) }, uuidv4)
  uuids.value = list.map((id) => {
    let v = uuidUpper.value ? id.toUpperCase() : id
    if (uuidNoHyphen.value) v = v.replaceAll('-', '')
    return v
  })
}

function copyAllUuids() {
  copy(uuids.value.join('\n'))
}

// ---------- 随机密码 ----------

const length = ref(16)
const useLower = ref(true)
const useUpper = ref(true)
const useDigit = ref(true)
const useSymbol = ref(false)
const noAmbiguous = ref(true)
const password = ref('')
const error = ref('')

const CHARSETS = {
  lower: 'abcdefghijkmnopqrstuvwxyz', // 去掉 l
  upper: 'ABCDEFGHJKLMNPQRSTUVWXYZ', // 去掉 I O
  digit: '23456789', // 去掉 0 1
  symbol: '!@#$%^&*()-_=+[]{};:,.<>?',
}
const AMBIGUOUS = new Set('lIO01'.split(''))

function buildPool(set) {
  if (!noAmbiguous.value) return set
  return [...set].filter((c) => !AMBIGUOUS.has(c)).join('')
}

function genPassword() {
  error.value = ''
  let chars = ''
  const required = []
  if (useLower.value) { const s = buildPool(CHARSETS.lower); chars += s; required.push(s) }
  if (useUpper.value) { const s = buildPool(CHARSETS.upper); chars += s; required.push(s) }
  if (useDigit.value) { const s = buildPool(CHARSETS.digit); chars += s; required.push(s) }
  if (useSymbol.value) { const s = CHARSETS.symbol; chars += s; required.push(s) }
  if (!chars) {
    error.value = '请至少勾选一个字符类型'
    return
  }
  const len = Math.min(Math.max(length.value, 4), 128)
  const random = crypto.getRandomValues(new Uint32Array(len))
  let result = [...random].map((n) => chars[n % chars.length])
  required.forEach((set, i) => {
    result[i] = set[random[i] % set.length]
  })
  password.value = result.slice(0, len).join('')
}

const strength = computed(() => {
  if (!password.value) return null
  const pool = new Set(password.value).size
  const entropy = Math.round(password.value.length * Math.log2(Math.max(pool, 2)))
  const color = entropy < 45 ? '#e64545' : entropy < 70 ? '#e8a13a' : '#3fb950'
  const label = entropy < 45 ? '弱' : entropy < 70 ? '中' : '强'
  return { label, color, entropy, width: Math.min(100, Math.round((entropy / 128) * 100)) }
})
</script>

<template>
  <div class="tool-root">
    <h4 class="tool-subtitle">UUID v4 批量生成</h4>
    <div class="tool-row">
      <label class="tool-field-inline">
        数量
        <input v-model.number="uuidCount" class="tool-input tool-input-sm" type="number" min="1" max="200" />
      </label>
      <label class="tool-check"><input v-model="uuidUpper" type="checkbox" /> 大写</label>
      <label class="tool-check"><input v-model="uuidNoHyphen" type="checkbox" /> 去掉横线</label>
      <button class="tool-btn" @click="genUuids">生成</button>
      <button class="tool-btn-ghost" :disabled="!uuids.length" @click="copyAllUuids">全部复制</button>
    </div>
    <pre v-if="uuids.length" class="tool-output">{{ uuids.join('\n') }}</pre>

    <h4 class="tool-subtitle">随机密码生成</h4>
    <div class="tool-row">
      <label class="tool-field-inline">
        长度
        <input v-model.number="length" class="tool-input tool-input-sm" type="number" min="4" max="128" />
      </label>
      <label class="tool-check"><input v-model="useLower" type="checkbox" /> 小写</label>
      <label class="tool-check"><input v-model="useUpper" type="checkbox" /> 大写</label>
      <label class="tool-check"><input v-model="useDigit" type="checkbox" /> 数字</label>
      <label class="tool-check"><input v-model="useSymbol" type="checkbox" /> 符号</label>
      <label class="tool-check"><input v-model="noAmbiguous" type="checkbox" /> 排除易混淆字符（lIO01）</label>
      <button class="tool-btn" @click="genPassword">生成密码</button>
    </div>
    <p v-if="error" class="tool-error" role="alert">{{ error }}</p>
    <template v-if="password">
      <button type="button" class="tool-code" style="font-size: 1rem; padding: 0.5rem 0.7rem" @click="copy(password)">{{ password }}</button>
      <div class="tool-strength">
        <div class="bar"><i :style="{ width: strength.width + '%', background: strength.color }"></i></div>
        <span class="tool-tip" :style="{ color: strength.color }">{{ strength.label }} · {{ strength.entropy }} bit</span>
      </div>
    </template>
    <div v-if="copied" class="tool-copied" role="status">已复制到剪贴板</div>
  </div>
</template>

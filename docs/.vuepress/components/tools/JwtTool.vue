<script setup>
import { computed, ref, watch } from 'vue'
import { useCopy } from './useCopy.js'

const input = ref('')
const secret = ref('')
const verifyState = ref('') // '' | 'ok' | 'fail' | 'unsupported'
const { copied, copy } = useCopy()

const parts = computed(() => input.value.trim().split('.'))

function b64urlDecode(part) {
  const b64 = part.replace(/-/g, '+').replace(/_/g, '/')
  const padded = b64 + '='.repeat((4 - (b64.length % 4)) % 4)
  const bytes = atob(padded)
  const arr = new Uint8Array(bytes.length)
  for (let i = 0; i < bytes.length; i++) arr[i] = bytes.charCodeAt(i)
  return new TextDecoder().decode(arr)
}

function pretty(part) {
  try {
    return JSON.stringify(JSON.parse(b64urlDecode(part)), null, 2)
  } catch {
    return null
  }
}

const isJwt = computed(() => parts.value.length === 3)
const header = computed(() => (isJwt.value ? pretty(parts.value[0]) : null))
const payload = computed(() => (isJwt.value ? pretty(parts.value[1]) : null))
const alg = computed(() => {
  try {
    return JSON.parse(b64urlDecode(parts.value[0])).alg
  } catch {
    return null
  }
})

const timeClaims = computed(() => {
  if (!payload.value) return []
  try {
    const p = JSON.parse(payload.value)
    return ['iat', 'nbf', 'exp']
      .filter((k) => typeof p[k] === 'number')
      .map((k) => {
        const date = new Date(p[k] * 1000)
        const label = { iat: '签发时间 iat', nbf: '生效时间 nbf', exp: '过期时间 exp' }[k]
        const extra =
          k === 'exp' ? (date.getTime() < Date.now() ? '（已过期）' : '（未过期）') : ''
        return `${label}：${date.toLocaleString()}${extra}`
      })
  } catch {
    return []
  }
})

// HS256/384/512 签名校验
watch([input, secret], async () => {
  verifyState.value = ''
  const token = input.value.trim()
  if (!token || !secret.value || !isJwt.value || !/^HS(256|384|512)$/.test(alg.value ?? '')) return
  const [h, p] = token.split('.')
  try {
    const key = await crypto.subtle.importKey(
      'raw',
      new TextEncoder().encode(secret.value),
      { name: 'HMAC', hash: `SHA-${alg.value.slice(2)}` },
      false,
      ['sign'],
    )
    const sig = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(`${h}.${p}`))
    const expected = btoa(String.fromCharCode(...new Uint8Array(sig)))
      .replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
    verifyState.value = expected === parts.value[2] ? 'ok' : 'fail'
  } catch {
    verifyState.value = 'unsupported'
  }
})

const showError = computed(() => input.value.trim() !== '' && (!header.value || !payload.value))
</script>

<template>
  <div class="tool-root">
    <div class="tool-pane">
      <span class="tool-pane-label">输入 Token</span>
      <textarea
        v-model="input" aria-label="输入 Token"
        class="tool-textarea tool-input-mono"
        rows="4"
        spellcheck="false"
        placeholder="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.xxx.yyy"
      ></textarea>
    </div>

    <template v-if="header && payload">
      <div class="tool-row">
        <span class="tool-tip">算法：{{ alg }}</span>
        <input
          v-model="secret" aria-label="可选签名校验密钥"
          class="tool-input tool-input-mono"
          style="flex: 1; min-width: 10rem"
          type="password"
          placeholder="输入密钥可校验 HS256/384/512 签名（可选）"
        />
        <span v-if="verifyState === 'ok'" class="tool-tip" style="color: #3fb950">✓ 签名校验通过</span>
        <span v-else-if="verifyState === 'fail'" class="tool-error" style="padding: 0.3rem 0.6rem">✗ 签名不匹配</span>
      </div>

      <div class="tool-panes">
        <div class="tool-pane">
          <span class="tool-pane-label">
            Header（头部）
            <button class="tool-btn-ghost tool-btn-small" @click="copy(header)">复制</button>
          </span>
          <pre class="tool-output">{{ header }}</pre>
        </div>
        <div class="tool-pane">
          <span class="tool-pane-label">
            Payload（载荷）
            <button class="tool-btn-ghost tool-btn-small" @click="copy(payload)">复制</button>
          </span>
          <pre class="tool-output">{{ payload }}</pre>
        </div>
      </div>

      <p v-for="(line, i) in timeClaims" :key="i" class="tool-tip" :style="line.includes('已过期') ? 'color: #e64545' : ''">{{ line }}</p>

      <p class="tool-tip">
        🔏 Signature：<button type="button" class="tool-code" @click="copy(parts[2])">{{ parts[2] }}</button>
      </p>
      <p class="tool-tip">提示：解码只展示内容；除提供密钥校验外，不会验证 RS/ES 等非对称算法签名。</p>
    </template>
    <p v-else-if="showError" class="tool-error" role="alert">不是有效的三段式 JWT Token（Header / Payload 需为 Base64URL 编码的 JSON）</p>
    <div v-if="copied" class="tool-copied" role="status">已复制到剪贴板</div>
  </div>
</template>

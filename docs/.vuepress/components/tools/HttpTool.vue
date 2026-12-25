<script setup>
import { ref, watch } from 'vue'
import { useCopy } from './useCopy.js'

const METHODS = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'HEAD', 'OPTIONS']

const method = ref('GET')
const url = ref('')

// 查询参数 / 请求头：{ enabled, key, value }
const params = ref([{ enabled: true, key: '', value: '' }])
const headers = ref([{ enabled: true, key: '', value: '' }])

const bodyMode = ref('none') // none | json | text | form
const body = ref('')

const sending = ref(false)
const error = ref('')
const response = ref(null)
const responseView = ref('pretty') // pretty | raw | headers

const { copied, copy } = useCopy()

// ---------- URL 拼接查询参数 ----------

function buildUrl() {
  const base = url.value.trim()
  if (!base) throw new Error('请输入请求地址')
  const active = params.value.filter((p) => p.enabled && p.key)
  if (!active.length) return base
  const hashIndex = base.indexOf('#')
  const hash = hashIndex >= 0 ? base.slice(hashIndex) : ''
  const beforeHash = hashIndex >= 0 ? base.slice(0, hashIndex) : base
  const sep = beforeHash.includes('?') ? '&' : '?'
  const qs = active.map((p) => `${encodeURIComponent(p.key)}=${encodeURIComponent(p.value)}`).join('&')
  return beforeHash + sep + qs + hash
}

function setContentType() {
  const ct = { json: 'application/json', text: 'text/plain', form: 'application/x-www-form-urlencoded' }[bodyMode.value]
  const row = headers.value.find((h) => h.enabled && h.key.toLowerCase() === 'content-type')
  if (ct) {
    if (row) row.value = ct
    else headers.value.unshift({ enabled: true, key: 'Content-Type', value: ct })
  } else if (row && !row.value) {
    headers.value = headers.value.filter((h) => h !== row)
  }
}
watch(bodyMode, setContentType)

// ---------- 发送请求 ----------

async function send() {
  error.value = ''
  response.value = null
  let target
  try {
    target = buildUrl()
  } catch (e) {
    error.value = e.message
    return
  }

  const headerObj = {}
  for (const h of headers.value) {
    if (h.enabled && h.key) headerObj[h.key] = h.value
  }

  const init = { method: method.value, headers: headerObj }
  if (!['GET', 'HEAD'].includes(method.value) && bodyMode.value !== 'none') {
    init.body = bodyMode.value === 'form' ? body.value : body.value
  }

  const ctrl = new AbortController()
  const timer = setTimeout(() => ctrl.abort(), 30000)
  init.signal = ctrl.signal

  sending.value = true
  const start = performance.now()
  try {
    const res = await fetch(target, init)
    const text = await res.text()
    const elapsed = Math.round(performance.now() - start)

    const resHeaders = []
    res.headers.forEach((value, key) => resHeaders.push({ key, value }))

    // 自动美化 JSON
    let pretty = text
    let isJson = false
    const ct = res.headers.get('content-type') ?? ''
    if (ct.includes('json') || /^[\[{]/.test(text.trim())) {
      try {
        pretty = JSON.stringify(JSON.parse(text), null, 2)
        isJson = true
      } catch {
        /* 保留原文 */
      }
    }

    response.value = {
      status: res.status,
      statusText: res.statusText,
      ok: res.ok,
      time: elapsed,
      size: new Blob([text]).size,
      headers: resHeaders,
      body: text,
      pretty,
      isJson,
    }
    saveHistory()
  } catch (e) {
    error.value =
      e.name === 'AbortError'
        ? '请求超时（30s）'
        : `请求失败：${e.message}。跨域请求需要目标接口允许 CORS（返回 Access-Control-Allow-Origin），否则浏览器会拦截。`
  } finally {
    clearTimeout(timer)
    sending.value = false
  }
}

// ---------- 历史记录 ----------

const HISTORY_KEY = 'VUEPRESS_TOOL_HTTP_HISTORY'
const history = ref([])
try {
  history.value = JSON.parse(localStorage.getItem(HISTORY_KEY) ?? '[]')
} catch {
  history.value = []
}

function saveHistory() {
  const item = { method: method.value, url: url.value, ts: Date.now() }
  history.value = [item, ...history.value.filter((h) => !(h.method === item.method && h.url === item.url))].slice(0, 20)
  localStorage.setItem(HISTORY_KEY, JSON.stringify(history.value))
}

function restore(item) {
  method.value = item.method
  url.value = item.url
}

function clearHistory() {
  history.value = []
  localStorage.removeItem(HISTORY_KEY)
}

// ---------- 行操作 ----------

function addRow(list) {
  list.push({ enabled: true, key: '', value: '' })
}

function removeRow(list, index) {
  list.splice(index, 1)
  if (!list.length) addRow(list)
}

const statusColor = (status) => {
  if (status < 300) return '#3fb950'
  if (status < 400) return '#e8a13a'
  if (status < 500) return '#e67e22'
  return '#e64545'
}

function formatBytes(n) {
  if (n < 1024) return `${n} B`
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`
  return `${(n / 1024 / 1024).toFixed(2)} MB`
}

function formatTime(ts) {
  const diff = Date.now() - ts
  if (diff < 60000) return '刚刚'
  if (diff < 3600000) return `${Math.floor(diff / 60000)} 分钟前`
  return new Date(ts).toLocaleString()
}
</script>

<template>
  <div class="tool-root">
    <!-- 请求行 -->
    <div class="tool-row">
      <select v-model="method" class="tool-select" style="font-family: ui-monospace, monospace; font-weight: 600">
        <option v-for="m in METHODS" :key="m" :value="m">{{ m }}</option>
      </select>
      <input
        v-model="url"
        class="tool-input tool-input-mono tool-flex-1"
        placeholder="https://api.example.com/users?id=1"
        spellcheck="false"
        @keyup.enter="send"
      />
      <button class="tool-btn" :disabled="sending" @click="send">
        {{ sending ? '请求中…' : '发送' }}
      </button>
    </div>

    <!-- 查询参数 -->
    <h4 class="tool-subtitle">查询参数（自动拼接到 URL）</h4>
    <div v-for="(row, i) in params" :key="i" class="tool-row" style="gap: 0.4rem">
      <input v-model="row.enabled" type="checkbox" :aria-label="`启用参数 ${i + 1}`" />
      <input v-model="row.key" class="tool-input tool-input-mono tool-flex-1" placeholder="参数名" spellcheck="false" />
      <input v-model="row.value" class="tool-input tool-input-mono tool-flex-1" placeholder="参数值" spellcheck="false" />
      <button class="tool-btn-ghost" style="padding: 0.3rem 0.6rem" @click="removeRow(params, i)">✕</button>
    </div>
    <div class="tool-row">
      <button class="tool-btn-ghost" style="padding: 0.3rem 0.8rem" @click="addRow(params)">+ 添加参数</button>
    </div>

    <!-- 请求头 -->
    <h4 class="tool-subtitle">请求头</h4>
    <div v-for="(row, i) in headers" :key="i" class="tool-row" style="gap: 0.4rem">
      <input v-model="row.enabled" type="checkbox" :aria-label="`启用请求头 ${i + 1}`" />
      <input v-model="row.key" class="tool-input tool-input-mono tool-flex-1" placeholder="Header 名，如 Authorization" spellcheck="false" />
      <input v-model="row.value" class="tool-input tool-input-mono tool-flex-1" placeholder="值" spellcheck="false" />
      <button class="tool-btn-ghost" style="padding: 0.3rem 0.6rem" @click="removeRow(headers, i)">✕</button>
    </div>
    <div class="tool-row">
      <button class="tool-btn-ghost" style="padding: 0.3rem 0.8rem" @click="addRow(headers)">+ 添加请求头</button>
    </div>

    <!-- 请求体 -->
    <h4 class="tool-subtitle">请求体（GET / HEAD 不发送）</h4>
    <div class="tool-row">
      <label v-for="(label, key) in { none: '无', json: 'JSON', text: '文本', form: '表单' }" :key="key" class="tool-check">
        <input v-model="bodyMode" type="radio" name="bodyMode" :value="key" /> {{ label }}
      </label>
    </div>
    <textarea
      v-if="bodyMode !== 'none'"
      v-model="body"
      class="tool-textarea tool-input-mono"
      rows="6"
      spellcheck="false"
      :placeholder="bodyMode === 'json' ? '{ &quot;name&quot;: &quot;苏禾&quot; }' : bodyMode === 'form' ? 'name=苏禾&age=23' : '输入请求体内容'"
    ></textarea>

    <!-- 错误 -->
    <p v-if="error" class="tool-error">{{ error }}</p>

    <!-- 响应 -->
    <template v-if="response">
      <h4 class="tool-subtitle">响应</h4>
      <div class="tool-row" style="flex-wrap: wrap; gap: 1rem">
        <span class="tool-tip" style="font-weight: 700" :style="{ color: statusColor(response.status) }">
          ● {{ response.status }} {{ response.statusText }}
        </span>
        <span class="tool-tip">耗时 {{ response.time }} ms</span>
        <span class="tool-tip">大小 {{ formatBytes(response.size) }}</span>
        <span style="flex: 1"></span>
        <label v-for="(label, key) in { pretty: '美化', raw: '原始', headers: `Headers(${response.headers.length})` }" :key="key" class="tool-check">
          <input v-model="responseView" type="radio" name="responseView" :value="key" /> {{ label }}
        </label>
        <button class="tool-btn-ghost" style="padding: 0.15rem 0.5rem; font-size: 0.75rem" @click="copy(responseView === 'headers' ? response.headers.map((h) => `${h.key}: ${h.value}`).join('\n') : response.body)">复制</button>
      </div>

      <pre v-if="responseView === 'pretty'" class="tool-output" style="max-height: 24rem; overflow-y: auto">{{ response.pretty || '（空响应体）' }}</pre>
      <pre v-else-if="responseView === 'raw'" class="tool-output" style="max-height: 24rem; overflow-y: auto">{{ response.body || '（空响应体）' }}</pre>
      <table v-else class="tool-table">
        <thead>
          <tr><th>Header</th><th>值</th></tr>
        </thead>
        <tbody>
          <tr v-for="(h, i) in response.headers" :key="i">
            <td class="tool-input-mono">{{ h.key }}</td>
            <td>{{ h.value }}</td>
          </tr>
        </tbody>
      </table>
    </template>

    <!-- 历史记录 -->
    <template v-if="history.length">
      <h4 class="tool-subtitle">
        历史记录
        <button class="tool-btn-ghost" style="padding: 0.1rem 0.5rem; font-size: 0.72rem; margin-left: 0.5rem" @click="clearHistory">清空</button>
      </h4>
      <div class="tool-kv">
        <div v-for="(item, i) in history" :key="i" class="tool-kv-row" style="cursor: pointer" @click="restore(item)">
          <span class="tool-kv-key" style="width: 5rem; font-family: ui-monospace, monospace; font-weight: 700" :style="{ color: statusColor(200) }">{{ item.method }}</span>
          <span class="tool-kv-value tool-input-mono" style="font-size: 0.8rem">{{ item.url }}</span>
          <span class="tool-tip" style="flex-shrink: 0">{{ formatTime(item.ts) }}</span>
        </div>
      </div>
    </template>

    <p class="tool-tip">提示：受浏览器安全限制，跨域请求需要目标接口开启 CORS；Cookie 等凭据默认不随跨域请求发送。</p>
    <div v-if="copied" class="tool-copied">已复制到剪贴板</div>
  </div>
</template>

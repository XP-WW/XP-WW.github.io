<script setup>
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import SiteIcon from './SiteIcon.vue'
import frameSource from './codeRunnerFrame.html?raw'
import { award } from './cabin.js'

const props = defineProps({
  code: { type: String, required: true },
  id: String, // 同一篇文章有多个实验时，为每段代码指定不同的 id。
})
const editor = ref(null)
const draft = ref(props.code)
const draftNote = ref('')
const copyState = ref('')
const running = ref(false)
const stopped = ref(false)
const error = ref('')
const output = ref(null)
let frame, timer, copyTimer, draftKey

function dispose() {
  if (!frame) return
  clearTimeout(timer)
  window.removeEventListener('message', receive)
  frame.remove()
  frame = null
  running.value = false
}

function receive(event) {
  if (event.source !== frame?.contentWindow || event.origin !== 'null') return
  const data = event.data
  if (data?.type !== 'js-result' || typeof data.output !== 'string' || typeof data.error !== 'string') return
  output.value = data.output.slice(0, 4200)
  error.value = data.error.slice(0, 500)
  if (!error.value) award('lab')
  dispose()
}

function clearFeedback() {
  clearTimeout(copyTimer)
  copyState.value = ''
  stopped.value = false
  output.value = null
  error.value = ''
}

function restore() {
  dispose()
  clearFeedback()
  // 固定挂载时的路径，站内切换文章时旧组件不会把草稿写入下一篇。
  draftKey = 'SUHE_JS_DRAFT:' + location.pathname + '#' + (props.id || '')
  draftNote.value = ''
  draft.value = props.code
  try {
    const saved = JSON.parse(sessionStorage.getItem(draftKey))
    if (!saved) return
    // 原文改过示例时，优先显示新代码。恢复的草稿只填入编辑框。
    if (saved.source !== props.code || typeof saved.value !== 'string' || saved.value.length > 8192) {
      sessionStorage.removeItem(draftKey)
      return
    }
    draft.value = saved.value
    draftNote.value = '已恢复本标签页的草稿'
  } catch {
    draftNote.value = '自动保存不可用'
  }
}

function edit(value) {
  clearFeedback()
  draft.value = value
  try {
    if (value === props.code) {
      sessionStorage.removeItem(draftKey)
      draftNote.value = ''
    } else {
      sessionStorage.setItem(draftKey, JSON.stringify({ source: props.code, value }))
      draftNote.value = '草稿已保存在本标签页'
    }
  } catch {
    draftNote.value = '自动保存不可用'
  }
}

function reset() {
  dispose()
  edit(props.code)
}

async function copyCode() {
  const value = draft.value
  clearTimeout(copyTimer)
  try {
    await navigator.clipboard.writeText(value)
    if (!editor.value || draft.value !== value) return
    copyState.value = 'copied'
    copyTimer = setTimeout(() => { copyState.value = '' }, 2000)
  } catch {
    if (!editor.value || draft.value !== value) return
    editor.value.focus()
    editor.value.select()
    copyState.value = 'manual'
  }
}

function stop() {
  if (!running.value) return
  dispose()
  stopped.value = true
}

function run() {
  if (running.value) return
  clearFeedback()
  if (draft.value.length > 8192) {
    error.value = '代码最多 8192 个字符。'
    return
  }
  running.value = true
  frame = document.createElement('iframe')
  frame.hidden = true
  frame.setAttribute('sandbox', 'allow-scripts')
  frame.srcdoc = frameSource
  frame.addEventListener('load', (e) => {
    if (e.target !== frame) return
    // 沙箱具有不透明来源，必须通过其专属窗口发送，不向其他窗口广播。
    frame.contentWindow.postMessage({ type: 'run-js', code: draft.value }, '*')
  }, { once: true })
  window.addEventListener('message', receive)
  timer = setTimeout(() => {
    error.value = '隔离环境未响应，已停止运行。'
    dispose()
  }, 4000)
  document.body.append(frame)
}

onMounted(() => watch([() => props.code, () => props.id], restore, { immediate: true }))
onBeforeUnmount(() => {
  clearTimeout(copyTimer)
  dispose()
})
</script>

<template>
  <section :id="id" class="runner" aria-label="JavaScript 代码实验" @keydown.esc="stop">
    <div class="toolbar">
      <strong><SiteIcon name="code" /> JavaScript</strong>
      <button type="button" title="恢复示例并清除草稿" @click="reset">重置</button>
      <button type="button" class="copy" aria-label="复制代码" title="复制代码" :disabled="!draft" @click="copyCode">
        <SiteIcon :name="copyState === 'copied' ? 'check' : 'copy'" :size="16" />
        <span>复制</span>
      </button>
      <button type="button" class="run" :title="running ? '停止运行 (Esc)' : '运行代码 (Ctrl / ⌘ + Enter)'"
        @click="running ? stop() : run()">
        <i v-if="running" aria-hidden="true"></i>
        <SiteIcon v-else name="play" :size="14" />{{ running ? '停止' : '运行' }}
      </button>
    </div>
    <textarea ref="editor" :value="draft" aria-label="JavaScript 代码" :rows="Math.min(16, Math.max(4, code.split('\n').length))"
      :readonly="running" maxlength="8192" spellcheck="false" autocapitalize="off" autocomplete="off" autocorrect="off"
      @input="edit($event.target.value)" @keydown.ctrl.enter.prevent="run" @keydown.meta.enter.prevent="run" />
    <div class="hint">
      <span role="status">
        {{ copyState === 'manual' ? '已选中代码，请手动复制' : copyState === 'copied' ? '代码已复制' : draftNote || '编辑后仅在本标签页保存草稿' }}
      </span>
      <span>{{ running ? 'Esc 停止' : 'Ctrl / ⌘ + Enter 运行' }}</span>
    </div>
    <div class="result" role="status" aria-atomic="true">
      <span>控制台</span>
      <div v-if="output" class="log">{{ output }}</div>
      <div v-if="error" class="error">{{ error }}</div>
      <span v-else-if="stopped">已停止运行。</span>
      <span v-else-if="!output">{{ running ? '正在运行…' : output === null ? '点击运行查看结果' : '运行完成，没有输出。' }}</span>
    </div>
  </section>
</template>

<style scoped lang="scss">
.runner {
  background: var(--vp-c-bg-elv);
  color: var(--vp-c-text);
  margin: 1.5rem 0;
  border-radius: 16px;
  border: 1px solid var(--vp-c-border);
  overflow: hidden;
}

.toolbar, .hint, strong, button {
  display: flex;
  align-items: center;
  gap: 6px;
}

.toolbar {
  padding: 10px clamp(10px, 3vw, 18px);
  font-size: .95rem;
}

strong { margin-right: auto; }

button {
  min-height: 40px;
  padding: 0 12px;
  background: transparent;
  color: inherit;
  font: inherit;
  border: 0;
  border-radius: 9px;
  cursor: pointer;
  &:hover { background: var(--vp-c-bg-soft); }
  &:focus-visible { outline: 2px solid var(--vp-c-accent); outline-offset: 2px; }
  &.run {
    background: var(--vp-c-accent-bg);
    color: var(--vp-c-accent-text);
    i { width: 10px; height: 10px; margin: 0 2px; background: currentColor; border-radius: 2px; }
    &:hover { filter: brightness(1.1); }
  }
  &:disabled { cursor: default; opacity: .55; }
}

textarea, .log {
  font: 1rem/1.55 ui-monospace, SFMono-Regular, Consolas, monospace;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}

textarea {
  display: block;
  width: 100%;
  box-sizing: border-box;
  padding: 14px clamp(10px, 3vw, 18px);
  color: inherit;
  background: var(--vp-c-bg-soft);
  border: 0;
  resize: vertical;
  &:focus { outline: 2px solid var(--vp-c-accent); outline-offset: -2px; }
}

.hint {
  padding: 8px clamp(10px, 3vw, 18px);
  justify-content: space-between;
  border-bottom: 1px solid var(--vp-c-border);
  font-size: .8rem;
  color: var(--vp-c-text-mute);
}

.result {
  padding: 12px clamp(10px, 3vw, 18px);
  max-height: 16rem;
  overflow: auto;
  font-size: .9rem;
  overflow-wrap: anywhere;
  span { margin-right: 14px; color: var(--vp-c-text-mute); }
  .log, .error { margin-top: 6px; }
  .error { color: var(--vp-c-red-1, #c73542); }
}

@media (max-width: 480px) {
  .toolbar { font-size: .875rem; gap: 3px; flex-wrap: wrap; }
  button { padding: 0 8px; }
  .copy { min-width: 40px; justify-content: center; }
  .copy span, .hint span + span { display: none; }
  textarea { min-height: 16em; }
}

@media (max-width: 360px) {
  strong svg { display: none; }
}
</style>

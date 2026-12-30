<script setup>
import { computed, nextTick, onMounted, onUnmounted, ref } from 'vue'
import { useRoute } from 'vue-router'
import SiteIcon from './SiteIcon.vue'
import { isPublisher, publishPhoto, signIn, signOut, validTitle } from './photoPublisher.js'
import { prepareUpload } from './prepareUpload.js'
import { captionLimit, normalizeCaption } from '../photoCaption.js'
import { places } from '../data/places.js'
import { validTakenAt } from '../photoTimeline.js'

const route = useRoute()
const enabled = ref(false)
const ready = ref(false)
const dialog = ref(null)
const password = ref(null)
const busy = ref('')
const error = ref('')
const title = ref('')
const existing = ref(null)
const description = ref('')
const place = ref('')
const takenAt = ref('')
const preview = ref('')
const commit = ref('')
const captionLength = computed(() => Array.from(description.value).length)
const canSubmit = computed(() => {
  if (captionLength.value > captionLimit) return false
  if (takenAt.value && !validTakenAt(takenAt.value)) return false
  if (existing.value) return normalizeCaption(description.value) !== existing.value.description ||
    place.value !== existing.value.place || takenAt.value !== existing.value.takenAt
  return preview.value && validTitle(title.value)
})
const heading = computed(() => {
  if (!ready.value) return '验证站长身份'
  if (commit.value) return existing.value ? '修改已提交' : '照片已提交'
  if (!existing.value) return '上传照片'
  return '编辑照片信息'
})
let photo = null

onMounted(() => {
  // 管理入口只在顶层安全页面挂载，静态生成的访客页不包含令牌表单。
  enabled.value = window.isSecureContext && window.top === window.self
  ready.value = isPublisher()
})

function clearPhoto() {
  if (photo) URL.revokeObjectURL(preview.value)
  preview.value = title.value = description.value = place.value = takenAt.value = ''
  existing.value = null
  photo = null
}
onUnmounted(clearPhoto)

async function edit(item) {
  if (!ready.value) return
  existing.value = item
  preview.value = item.thumb
  title.value = item.title
  description.value = item.description
  place.value = item.place
  takenAt.value = item.takenAt
  await nextTick()
  dialog.value.showModal()
}
defineExpose({ ready, edit })

function close() {
  if (busy.value) return
  dialog.value.close()
  if (password.value) password.value.value = ''
  clearPhoto()
  error.value = commit.value = ''
}

function logout() {
  signOut()
  ready.value = false
}

async function login() {
  if (busy.value) return
  busy.value = '正在验证…'
  error.value = ''
  try {
    const request = signIn(password.value.value)
    password.value.value = ''
    await request
    ready.value = true
  } catch (e) {
    error.value = e.message
  } finally {
    busy.value = ''
  }
}

async function selectFile(event) {
  const file = event.target.files[0]
  if (!file) return
  event.target.value = ''
  clearPhoto()
  busy.value = '正在处理照片…'
  error.value = ''
  try {
    const image = await prepareUpload(file)
    if (!dialog.value) return
    photo = image
    preview.value = URL.createObjectURL(photo)
    title.value = file.name.replace(/\.[^.]+$/, '').trim().slice(0, 60)
  } catch (e) {
    error.value = e.message
  } finally {
    busy.value = ''
  }
}

async function publish() {
  if (busy.value || !canSubmit.value) return
  busy.value = '正在提交…'
  error.value = ''
  try {
    commit.value = await publishPhoto({
      title: title.value, photo, description: description.value, place: place.value, takenAt: takenAt.value, existing: existing.value,
    })
  } catch (e) {
    ready.value = isPublisher()
    error.value = e.message
  } finally {
    busy.value = ''
  }
}
</script>

<template>
  <aside v-if="enabled && (ready || route.query.admin === '1' || preview)" class="publisher" aria-label="照片墙管理">
    <div class="actions">
      <button type="button" class="site-button primary" @click="dialog.showModal()">
        <SiteIcon :name="ready ? 'upload' : 'github'" :size="18" />{{ ready ? '上传照片' : '站长登录' }}
      </button>
      <button v-if="ready" type="button" class="logout" @click="logout">退出</button>
    </div>

    <dialog ref="dialog" class="panel" aria-labelledby="publish-title" @cancel.prevent="close" @click.self="close">
      <div class="sheet">
        <header>
          <h2 id="publish-title">{{ heading }}</h2>
          <button type="button" aria-label="关闭" :disabled="!!busy" @click="close"><SiteIcon name="close" /></button>
        </header>
        <form v-if="!ready" autocomplete="off" @submit.prevent="login">
          <p>仅限 XP-WW。令牌只发送到 GitHub，刷新页面或退出后清除。</p>
          <label>GitHub 细粒度令牌
            <input ref="password" type="password" placeholder="github_pat_…" required autocomplete="off" spellcheck="false" :disabled="!!busy" />
          </label>
          <p><a href="https://github.com/settings/personal-access-tokens/new?name=Blog+photos&amp;target_name=XP-WW&amp;contents=write&amp;expires_in=30" target="_blank" rel="noopener noreferrer">创建令牌 ↗</a> 时仅选择 XP-WW.github.io，授予 Contents 读写权限。</p>
          <button class="site-button primary" :disabled="!!busy">{{ busy || '验证身份' }}</button>
        </form>
        <template v-else-if="commit">
          <img :src="preview" :alt="title" />
          <p role="status">部署完成后刷新照片墙即可看到「{{ title }}」。<a href="https://github.com/XP-WW/XP-WW.github.io/actions/workflows/deploy.yml" target="_blank" rel="noopener noreferrer">查看部署进度 ↗</a></p>
          <div class="actions">
            <button class="site-button" @click="clearPhoto(); commit = ''">继续上传</button>
            <button class="site-button primary" @click="close">完成</button>
          </div>
        </template>
        <form v-else @submit.prevent="publish">
          <template v-if="existing">
            <img :src="preview" :alt="title" />
            <strong>{{ title }}</strong>
          </template>
          <label v-else class="picker" :class="{ filled: preview }">
            <input type="file" accept="image/jpeg,image/png,image/webp" aria-label="选择照片" :disabled="!!busy" @change="selectFile" />
            <img v-if="preview" :src="preview" alt="待发布照片预览" />
            <SiteIcon v-else name="camera" :size="32" />
            <span>{{ preview ? '更换照片' : '选择照片' }}</span>
            <small v-if="!preview">JPG、PNG 或 WebP，最大 25 MB</small>
          </label>
          <label v-if="preview && !existing">照片标题
            <input v-model="title" :disabled="!!busy" required maxlength="60" placeholder="为照片取个名字" />
            <small v-if="!validTitle(title)">请使用文字、数字、空格或常用标点，不能包含路径或扩展名。</small>
          </label>
          <label v-if="preview">
            <span class="field-name">一句话描述（选填）<span>{{ captionLength }} / {{ captionLimit }}</span></span>
            <textarea v-model="description" :disabled="!!busy" rows="2"
              placeholder="写下拍照时的心情，或这个瞬间的故事" />
            <small v-if="captionLength > captionLimit">请再精简 {{ captionLength - captionLimit }} 个字。</small>
          </label>
          <label v-if="preview">关联到旅行地图（选填）
            <select v-model="place" :disabled="!!busy">
              <option value="">不关联地点</option>
              <option v-for="item in places" :key="item.name" :value="item.name">{{ item.region }} · {{ item.fullName }}</option>
            </select>
          </label>
          <label v-if="preview">拍摄年月或日期（选填）
            <input v-model.trim="takenAt" :disabled="!!busy" autocomplete="off" maxlength="10"
              placeholder="如 2026-12 或 2026-12-25" :aria-invalid="!!takenAt && !validTakenAt(takenAt)" />
            <small v-if="takenAt && !validTakenAt(takenAt)">请填写有效日期，格式为 YYYY-MM 或 YYYY-MM-DD。</small>
          </label>
          <p v-if="existing">描述、地点和拍摄时间会公开显示，清空后保存即可移除。历史版本仍在公开仓库中。</p>
          <p v-else>照片会压缩为 JPG 并移除原片元数据。照片、标题、描述、地点和手填的拍摄时间会保留在公开仓库的提交历史中。</p>
          <button class="site-button primary" :disabled="!!busy || !canSubmit">{{ busy || (existing ? '保存修改' : '确认公开发布') }}</button>
        </form>
        <p v-if="error" role="alert">{{ error }}</p>
      </div>
    </dialog>
  </aside>
</template>

<style scoped lang="scss">
.publisher {
  display: flex;
  justify-content: flex-end;
  margin: 0 0 16px;
  button { cursor: pointer; }
  button:disabled { opacity: .55; cursor: default; transform: none; }
  .logout, header button { display: grid; place-items: center; background: none; border: none; padding: 8px; color: var(--vp-c-text-subtle); }
  dialog { padding: 0; margin: auto; width: min(460px, 92vw); max-height: 92dvh; color: var(--vp-c-text); }
  dialog::backdrop { background: rgb(8 16 32 / 55%); backdrop-filter: blur(5px); }
  .sheet, form, label { display: grid; gap: 16px; min-width: 0; }
  .sheet { padding: clamp(18px, 5vw, 28px); }
  header { display: flex; align-items: center; justify-content: space-between; }
  h2 { font-size: 1.25rem; }
  p, small { margin: 0; font-size: .86rem; line-height: 1.65; color: var(--vp-c-text-subtle); }
  a { color: var(--vp-c-accent); }
  [role='alert'], label:not(.picker) small { color: var(--vp-c-red-1, #dc5050); }
  label { gap: 8px; font-size: .95rem; }
  .field-name { display: flex; justify-content: space-between; align-items: center; }
  .field-name span { font-size: .8rem; color: var(--vp-c-text-subtle); }
  strong { overflow-wrap: anywhere; }
  input, textarea, select { width: 100%; padding: 12px; background: transparent; color: inherit; font-size: 1rem; border: 1px solid var(--vp-c-border); border-radius: 10px; }
  textarea { resize: vertical; line-height: 1.5; }
  img { width: 100%; max-height: 32dvh; border-radius: 10px; object-fit: contain; }
  .picker {
    position: relative;
    background: var(--vp-c-bg-soft);
    color: var(--vp-c-accent);
    border: 1px dashed var(--vp-c-border);
    border-radius: 12px;
    justify-items: center;
    padding: 36px 10px;
    &:hover, &:focus-within { border-color: currentColor; }
    &.filled { padding: 10px; }
    input { position: absolute; inset: 0; height: 100%; opacity: 0; cursor: pointer; }
  }
  .actions { justify-content: flex-end; }
}
</style>

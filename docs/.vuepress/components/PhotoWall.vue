<script setup>
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import publicPhotos from '@temp/photos.js'
import { readPhotos, savePhoto, releasePhoto, deletePhoto, renamePhoto } from './localPhotos.js'
import SiteIcon from './SiteIcon.vue'

const local = ref([])
const filter = ref('全部')
const all = computed(() => [...local.value, ...publicPhotos])
const photos = computed(() => filter.value === '全部' ? all.value : filter.value === '仅本机' ? local.value : publicPhotos)
const picker = ref(null)
const publish = ref(null)
const viewer = ref(null)
const current = ref(null)
const position = computed(() => photos.value.findIndex(photo => photo.id === current.value?.id))
const editing = ref(false)
const removing = ref(false)
const title = ref('')
const drag = ref(false)
const progress = ref('')
const message = ref('')
const storageError = ref(false)
const editError = ref('')
let disposed = false

onMounted(async () => {
  try {
    const loaded = await readPhotos()
    if (disposed) loaded.forEach(releasePhoto)
    else local.value = loaded
  } catch {
    storageError.value = true
  }
})

onBeforeUnmount(() => {
  disposed = true
  local.value.forEach(releasePhoto)
})

async function addFiles(files) {
  drag.value = false
  if (!files.length || progress.value || storageError.value) return
  const list = Array.from(files)
  picker.value.value = ''
  message.value = ''
  filter.value = '全部'
  const failures = []
  // 顺序解码，避免几十张手机原图同时占用内存。
  for (const [i, file] of list.entries()) {
    if (disposed) return
    progress.value = '正在处理 ' + (i + 1) + ' / ' + list.length
    try {
      const photo = await savePhoto(file)
      if (disposed) releasePhoto(photo)
      else local.value.unshift(photo)
    } catch (error) {
      const reason = error.name === 'QuotaExceededError' ? '浏览器存储空间不足'
        : error.name === 'Error' ? error.message : '无法读取或保存图片'
      failures.push(file.name + '，' + reason)
    }
  }
  progress.value = ''
  if (failures.length) message.value = failures.length + ' 张未保存。' + failures[0]
}

function open(photo) {
  current.value = photo
  editing.value = removing.value = false
  title.value = photo.title
  editError.value = ''
  if (!viewer.value.open) viewer.value.showModal()
}

function step(delta) {
  if (editing.value || removing.value || !current.value) return
  open(photos.value[(position.value + delta + photos.value.length) % photos.value.length])
}

let touchX = 0
function swipe(event) {
  const distance = event.changedTouches[0].screenX - touchX
  if (Math.abs(distance) > 55) step(distance > 0 ? -1 : 1)
}

async function change() {
  const photo = current.value
  if (!photo?.local) return
  try {
    if (removing.value) {
      await deletePhoto(photo.id)
      local.value = local.value.filter(item => item.id !== photo.id)
      viewer.value?.close()
      releasePhoto(photo)
      if (!local.value.length) filter.value = '全部'
    } else if (title.value.trim()) {
      const next = title.value.trim()
      await renamePhoto(photo.id, next)
      photo.title = next
      editing.value = false
    }
  } catch {
    editError.value = '未能保存更改，请刷新后重试。'
  }
}
</script>

<template>
  <div class="wall" :class="{ dragging: drag }" @dragover.prevent="drag = !storageError"
    @dragleave="!$event.currentTarget.contains($event.relatedTarget) && (drag = false)"
    @drop.prevent="addFiles($event.dataTransfer.files)">
    <header class="page-heading">
      <div>
        <h1>照片墙</h1>
        <p>收藏喜欢的风景，留住日常的小瞬间。</p>
      </div>
      <div class="actions">
        <button class="site-button" type="button" @click="publish.showModal()">
          <SiteIcon name="github" :size="17" />站长发布
        </button>
        <button class="site-button primary" type="button" :disabled="!!progress || storageError" @click="picker.click()">
          <SiteIcon name="upload" :size="18" />上传照片
        </button>
        <input ref="picker" type="file" accept="image/jpeg,image/png,image/webp" multiple hidden @change="addFiles($event.target.files)" />
      </div>
    </header>

    <div v-if="all.length" class="toolbar">
      <div role="group" aria-label="照片范围">
        <button v-for="item in ['全部', '已公开', '仅本机']" :key="item" type="button"
          :aria-pressed="filter === item" @click="filter = item">{{ item }}</button>
      </div>
      <span>共 {{ photos.length }} 张</span>
    </div>
    <p v-if="storageError" role="alert">浏览器未允许本地存储，暂时只能浏览公开照片。</p>
    <p v-else-if="progress || message" role="status">{{ progress || message }}</p>
    <p v-else-if="all.length" class="note"><SiteIcon name="lock" :size="15" />「上传照片」只保存在当前浏览器，清除网站数据后会丢失。</p>

    <div v-if="photos.length" class="gallery" :style="{ '--count': photos.length }">
      <button v-for="photo in photos" :key="photo.id" type="button" class="picture panel"
        :aria-label="'查看' + photo.title" @click="open(photo)">
        <img :src="photo.thumb" :alt="photo.title" :width="photo.width" :height="photo.height" loading="lazy" decoding="async" />
        <span class="caption">
          <strong>{{ photo.title }}</strong>
          <span v-if="photo.local"><SiteIcon name="lock" :size="14" />仅本机</span>
        </span>
      </button>
    </div>
    <div v-else-if="filter === '已公开' || storageError" class="empty panel">
      <SiteIcon name="photo" :size="38" />
      <strong>还没有公开照片</strong>
    </div>
    <button v-else class="empty panel" type="button" :disabled="!!progress" @click="picker.click()">
      <span class="prints" aria-hidden="true"><i></i><i></i></span>
      <strong>拖入照片，或点击这里选择</strong>
      <span>支持多选 JPG、PNG、WebP，单张不超过 25 MB</span>
      <span class="note"><SiteIcon name="lock" :size="15" />仅保存在当前浏览器，不会自动公开</span>
    </button>
    <div v-if="drag" class="drop"><SiteIcon name="upload" :size="36" />松开即可添加到本机相册</div>

    <dialog ref="publish" class="publish panel" aria-label="发布到公开照片墙" @click.self="publish.close()">
      <div>
        <button class="dismiss" type="button" aria-label="关闭" @click="publish.close()"><SiteIcon name="close" /></button>
        <h2 class="section-title"><SiteIcon name="photo" />发布到公开照片墙</h2>
        <p>使用有仓库写入权限的 GitHub 账号，将照片上传到 <code>photos/</code> 目录。提交到 main 分支后，博客会自动部署，所有访客都能看到。</p>
        <p>原文件和文件名会公开。建议打开本机照片，下载去除位置等元数据的压缩副本，再用照片标题命名并上传。</p>
        <a class="site-button primary" href="https://github.com/XP-WW/XP-WW.github.io/upload/main/photos" target="_blank" rel="noopener noreferrer">
          前往 GitHub 上传 <SiteIcon name="external" :size="16" />
        </a>
      </div>
    </dialog>

    <dialog ref="viewer" class="viewer" aria-label="查看照片" @click.self="viewer.close()" @close="current = null"
      @keydown.left="step(-1)" @keydown.right="step(1)">
      <template v-if="current">
        <button class="dismiss" type="button" aria-label="关闭大图" @click="viewer.close()"><SiteIcon name="close" /></button>
        <div class="count">{{ position + 1 }} / {{ photos.length }}</div>
        <div class="stage" @touchstart.passive="touchX = $event.touches[0].screenX" @touchend.passive="swipe" @click.self="viewer.close()">
          <img :src="current.src" :alt="current.title" />
          <template v-if="photos.length > 1 && !editing && !removing">
            <button type="button" aria-label="上一张" class="prev" @click="step(-1)"><SiteIcon name="chevron" /></button>
            <button type="button" aria-label="下一张" class="next" @click="step(1)"><SiteIcon name="chevron" /></button>
          </template>
        </div>
        <form v-if="editing || removing" @submit.prevent="change">
          <span v-if="removing">从本机删除这张照片？</span>
          <input v-else v-model="title" maxlength="80" aria-label="照片标题" required />
          <button type="button" @click="open(current)">取消</button>
          <button type="submit" :disabled="!removing && !title.trim()">{{ removing ? '确认删除' : '保存' }}</button>
        </form>
        <div v-else class="viewer-info">
          <strong>{{ current.title }}</strong>
          <div v-if="current.local">
            <button type="button" aria-label="修改标题" title="修改标题" @click="editing = true"><SiteIcon name="edit" /></button>
            <a :href="current.src" :download="current.title + current.extension" aria-label="下载压缩副本" title="下载压缩副本"><SiteIcon name="download" /></a>
            <button type="button" aria-label="删除照片" title="删除照片" @click="removing = true"><SiteIcon name="trash" /></button>
          </div>
        </div>
        <p v-if="editError" role="alert">{{ editError }}</p>
      </template>
    </dialog>
  </div>
</template>

<style scoped lang="scss">
.wall {
  position: relative;
  button { cursor: pointer; color: inherit; font: inherit; }
  button:disabled { cursor: default; opacity: .6; }
  button:not(.panel, .site-button) { border: 0; background: transparent; }
  .site-button.primary { color: var(--vp-c-accent-text); }
  .page-heading, .toolbar, .caption, .caption span, .note, .viewer-info, .viewer-info div, form {
    display: flex;
    align-items: center;
    gap: 8px;
  }
  .page-heading, .toolbar, .caption { justify-content: space-between; }
  .page-heading { flex-wrap: wrap; gap: 18px; }
  .page-heading button { font-weight: 550; font-size: .94rem; }
  .toolbar, .note, [role='status'], [role='alert'] { font-size: .88rem; color: var(--vp-c-text-mute); }
  .toolbar button {
    border-radius: 9px;
    padding: 9px 16px;
    font-weight: 550;
    &:hover { color: var(--vp-c-accent); }
    &[aria-pressed='true'] { background: var(--vp-c-accent-bg); color: var(--vp-c-accent-text); }
  }
  .note { font-size: .82rem; color: var(--vp-c-text-subtle); line-height: 1.6; }
  p.note, [role='status'], [role='alert'] { margin: 16px 0 22px; overflow-wrap: anywhere; }
}

.empty, .drop {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 12px;
  width: 100%;
  min-height: clamp(360px, 54vh, 540px);
  text-align: center;
  padding: 36px 18px;
  strong { font-size: 1.2rem; }
}
.wall .empty {
  border: 1.5px dashed color-mix(in srgb, var(--vp-c-accent) 24%, var(--vp-c-border));
  background: radial-gradient(ellipse 50% 80% at 50% 32%, var(--vp-c-accent-soft), transparent), var(--vp-c-bg-elv);
  span { color: var(--vp-c-text-subtle); font-size: .88rem; line-height: 1.7; }
  .note { margin-top: 14px; font-size: .8rem; gap: 6px; }
}
button.empty:hover {
  border-color: var(--vp-c-accent);
  strong { color: var(--vp-c-accent); }
  i:first-child { transform: translateX(-39%) rotate(-18deg); }
  i:last-child { transform: translateX(35%) rotate(14deg); }
}
.prints {
  display: grid;
  margin: 0 0 24px;
  i {
    grid-area: 1 / 1;
    width: clamp(116px, 20vw, 162px);
    aspect-ratio: 1.28;
    border: 6px solid white;
    border-bottom-width: 15px;
    border-radius: 8px;
    background: url('/lakeside-night.webp') 73% center / cover;
    transform: translateX(-34%) rotate(-13deg);
    box-shadow: 0 6px 22px #14234425;
    transition: transform .24s;
    &:last-child {
      background-image: url('/lakeside.webp');
      background-position: right;
      transform: translateX(30%) rotate(9deg);
    }
  }
}
.drop {
  position: absolute;
  inset: 0;
  height: 100%;
  border: 2px dashed var(--vp-c-accent);
  border-radius: 16px;
  background: var(--vp-c-bg-elv);
  color: var(--vp-c-accent);
  pointer-events: none;
}

.gallery {
  --columns: 4;
  columns: var(--columns);
  column-gap: var(--card-gap);
  &:not(:has(> :nth-child(5))) {
    display: grid;
    align-items: start;
    grid-template-columns: repeat(min(var(--columns), var(--count)), minmax(0, 1fr));
  }
  &:has(> :only-child) { max-width: 640px; margin-inline: auto; }
}
.picture {
  display: block;
  width: 100%;
  padding: 0;
  margin-bottom: var(--card-gap);
  overflow: hidden;
  break-inside: avoid;
  text-align: left;
  transition: transform .2s, box-shadow .2s;
  img { display: block; width: 100%; height: auto; }
  &:hover { transform: translateY(-3px); box-shadow: 0 10px 24px #17264418; }
  .caption {
    padding: 14px 16px;
    font-size: .94rem;
    strong { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    span { flex: none; font-size: .76rem; color: var(--vp-c-text-subtle); gap: 4px; }
  }
}
dialog {
  color: var(--vp-c-text);
  padding: 0;
  &::backdrop { background: rgb(5 12 26 / 65%); }
  .dismiss { position: absolute; top: 12px; right: 12px; }
  button, a { display: inline-grid; place-items: center; min-width: 38px; min-height: 38px; border-radius: 9px; }
}
.publish {
  width: min(450px, 92vw);
  > div { padding: 30px 25px 24px; }
  h2 { font-size: 1.15rem; padding-right: 26px; }
  p { color: var(--vp-c-text-mute); font-size: .93rem; line-height: 1.8; }
  .site-button { display: flex; margin-top: 20px; }
}
.viewer {
  position: fixed;
  inset: 0;
  margin: auto;
  border: 0;
  background: none;
  color: white;
  max-width: 100vw;
  max-height: 100dvh;
  width: 100%;
  &::backdrop { background: rgb(5 10 22 / 94%); }
  .count { text-align: center; padding: 20px 0; font-size: .9rem; font-variant-numeric: tabular-nums; }
  .dismiss, .prev, .next { position: fixed; z-index: 1; }
  .prev, .next { top: calc(50% - 20px); }
  .prev { left: 12px; transform: rotate(180deg); }
  .next { right: 12px; }
  .stage { display: grid; place-items: center; min-height: 25vh; }
  img { display: block; max-width: 94vw; max-height: min(78dvh, 100dvh - 168px); border-radius: 8px; }
  button:not(.panel, .site-button), a {
    color: white;
    background: #233043c9;
    &:hover { background: #47566e; }
  }
  .viewer-info, form { justify-content: center; padding: 16px; flex-wrap: wrap; gap: 14px; }
  strong { overflow-wrap: anywhere; text-align: center; }
  input { min-width: 0; max-width: 100%; border-radius: 8px; border: 0; padding: 10px; font-size: 1rem; }
  form button { padding: 0 14px; }
  [role='alert'] { color: white; text-align: center; }
}
:global(body:has(.viewer[open])) { overflow: hidden; }

@media (max-width: 1200px) { .gallery { --columns: 3; } }
@media (max-width: 900px) { .gallery { --columns: 2; } }
@media (max-width: 620px) {
  .wall {
    .page-heading { margin-bottom: 22px; }
    .page-heading button { font-size: .88rem; }
    .toolbar button { padding: 9px 11px; }
    .empty { min-height: 368px; padding-inline: 13px; strong { font-size: 1.06rem; } span { font-size: .79rem; } }
    .caption { padding: 10px; font-size: .85rem; flex-direction: column; align-items: start; gap: 5px; strong { max-width: 100%; } }
  }
}
</style>

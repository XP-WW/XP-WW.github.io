<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, ref, shallowRef, watch, watchPostEffect } from 'vue'
import { useRoute } from 'vuepress/client'
import { gridSize, mapColors, sampleBlocks } from '../pixelArt.js'
import SiteIcon from '../SiteIcon.vue'

const props = defineProps({ inline: Boolean, snapshot: Object })
const route = useRoute()
const palettes = [
  { key: 'sunset', name: '暮霞', colors: ['191b42', '393269', '62508b', '975487', 'cf5f7e', 'ff876e', 'ffb973', 'ffdf9e', 'fff8dd'] },
  { key: 'moon', name: '月夜', colors: ['0b102e', '222258', '313e96', '436ac1', '3a9ad3', '76cfee', 'aaf4ec', 'fff4c6'] },
  { key: 'green', name: '掌机', colors: ['183c38', '35725c', '86b966', 'e0f8a6'] },
  { key: 'original', name: '原色', colors: [] },
]
const demos = [
  { name: '晴昼', path: '/lakeside.webp', icon: 'sun' },
  { name: '星夜', path: '/lakeside-night.webp', icon: 'moon' },
]
const source = shallowRef(null)
const selected = ref(null)
const input = ref(null)
const before = ref(null)
const after = ref(null)
const busy = ref(false)
const dragging = ref(false)
const error = ref('')
const cells = ref(144)
const choice = ref(0)
const dither = ref(true)
const split = ref(40)
const scale = ref(8)
const copied = ref(false)
const manual = ref(null)
const manualLink = ref('')
const maxCells = computed(() => source.value ? Math.min(240, Math.max(source.value.width, source.value.height)) : 240)
const ratio = computed(() => source.value ? source.value.width / source.value.height : 16 / 9)
const grid = computed(() => source.value && sampleBlocks(source.value, cells.value))
const palette = computed(() => palettes[choice.value].colors.map(hex =>
  hex.match(/../g).map(channel => parseInt(channel, 16))))
const outputSize = computed(() => grid.value && [grid.value.width * scale.value, grid.value.height * scale.value].join(' × '))

// 参数链接只带站内示例的昼夜标记。文件名、图片地址及当前网址的其余参数不参与分享。
const settings = computed(() => new URLSearchParams({
  tone: palettes[choice.value].key,
  cells: String(Math.max(24, cells.value)),
  dither: dither.value ? '1' : '0',
  scene: selected.value === demos[1].name ? 'night' : 'day',
}).toString())

watch([settings, source], () => {
  copied.value = false
  manualLink.value = ''
})

async function share() {
  const url = location.origin + '/tools/pixel.html?' + settings.value
  const current = request
  const unchanged = () => current === request && url.endsWith('?' + settings.value)
  try {
    await navigator.clipboard.writeText(url)
    if (unchanged()) copied.value = true
  } catch {
    if (!unchanged()) return
    manualLink.value = url
    await nextTick()
    manual.value?.focus({ preventScroll: true })
    manual.value?.select()
  }
}

// 对比只改裁剪位置。更换调色板时复用已经分块的像素。
watchPostEffect(() => {
  const blocks = grid.value
  if (!blocks || !after.value) return
  const data = mapColors(blocks, palette.value, dither.value)
  const canvas = after.value
  canvas.width = blocks.width
  canvas.height = blocks.height
  canvas.getContext('2d').putImageData(new ImageData(data, blocks.width, blocks.height), 0, 0)
})

let request = 0
async function loadImage(demo, file) {
  const id = ++request
  error.value = ''
  busy.value = true
  let url
  try {
    if (file) {
      if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
        error.value = '请选择 JPG、PNG 或 WebP 图片。'
        return
      }
      if (file.size > 20 * 1024 * 1024) {
        error.value = '图片超过 20 MB，请缩小后再试。'
        return
      }
      url = URL.createObjectURL(file)
    }
    const img = new Image()
    img.src = url || demo.path
    await img.decode()
    if (id !== request) return
    const w = img.naturalWidth, h = img.naturalHeight
    // 站内横幅取右侧湖边景物。读者导入的图片完整保留构图。
    const crop = file ? w : Math.min(w, Math.round(h * 16 / 9))
    const { width, height } = gridSize(crop, h, 1536)
    const canvas = before.value
    canvas.width = width
    canvas.height = height
    const ctx = canvas.getContext('2d', { willReadFrequently: true })
    ctx.imageSmoothingQuality = 'high'
    ctx.drawImage(img, w - crop, 0, crop, h, 0, 0, width, height)
    source.value = ctx.getImageData(0, 0, width, height)
    selected.value = demo?.name || '本地图片'
    cells.value = Math.min(cells.value < 24 ? 144 : cells.value, maxCells.value)
    split.value = 40
  } catch {
    if (id === request) error.value = '图片读取失败，请换一张试试。'
  } finally {
    if (url) URL.revokeObjectURL(url)
    if (id === request) busy.value = false
  }
}

function chooseFile(files) {
  dragging.value = false
  if (props.snapshot) return
  if (files?.length) loadImage(null, files[0])
  input.value.value = ''
}

function reset() {
  cells.value = Math.min(144, maxCells.value)
  choice.value = 0
  split.value = 40
  dither.value = true
  scale.value = 8
  error.value = ''
  copied.value = false
  manualLink.value = ''
}

function download() {
  const canvas = document.createElement('canvas')
  canvas.width = grid.value.width * scale.value
  canvas.height = grid.value.height * scale.value
  const ctx = canvas.getContext('2d')
  ctx.imageSmoothingEnabled = false
  ctx.drawImage(after.value, 0, 0, canvas.width, canvas.height)
  const name = '像素画-' + palettes[choice.value].name + '-' + canvas.width + 'x' + canvas.height + '.png'
  canvas.toBlob(blob => {
    if (!blob) {
      error.value = '导出失败，请降低倍率后重试。'
      return
    }
    const link = document.createElement('a')
    link.href = URL.createObjectURL(blob)
    link.download = name
    link.click()
    setTimeout(() => URL.revokeObjectURL(link.href), 30000)
  }, 'image/png')
}

onMounted(() => {
  if (props.snapshot) {
    const canvas = before.value
    canvas.width = props.snapshot.width
    canvas.height = props.snapshot.height
    canvas.getContext('2d').putImageData(props.snapshot, 0, 0)
    source.value = props.snapshot
    return
  }
  const { tone, cells: count, dither: dots, scene } = props.inline ? {} : route.query
  const index = palettes.findIndex(item => item.key === tone)
  if (index >= 0) choice.value = index
  if (typeof count === 'string' && /^\d{2,3}$/.test(count) && +count >= 24 && +count <= 240) cells.value = +count
  if (dots === '0') dither.value = false
  loadImage(demos[scene === 'night' ? 1 : 0])
})
onBeforeUnmount(() => { request++ })
</script>

<template>
  <section id="pixel-studio" class="studio" aria-label="像素画工坊"
    @dragover.prevent="dragging = !snapshot && $event.dataTransfer.types.includes('Files')"
    @dragleave="!$event.currentTarget.contains($event.relatedTarget) && (dragging = false)"
    @drop.prevent="chooseFile($event.dataTransfer.files)">
    <div class="workbench">
      <div class="workspace">
        <div v-if="!snapshot" class="sources">
          <div role="group" aria-label="湖畔示例">
            <button v-for="demo in demos" :key="demo.name" type="button"
              :aria-pressed="selected === demo.name" @click="loadImage(demo)">
              <SiteIcon :name="demo.icon" :size="16" />{{ demo.name }}
            </button>
          </div>
          <input ref="input" hidden type="file" accept="image/jpeg,image/png,image/webp" @change="chooseFile($event.target.files)">
          <button type="button" class="open-file" :aria-pressed="selected === '本地图片'" @click="input.click()">
            <SiteIcon name="upload" :size="16" />选图片
          </button>
        </div>
        <div class="frame" :class="{ busy }">
          <div class="picture" :style="{ '--ratio': ratio, '--split': split + '%' }">
            <canvas ref="before" aria-label="原图" />
            <canvas ref="after" :aria-label="palettes[choice].name + '像素画'" />
            <template v-if="source">
              <span v-show="split >= 30 && split < 100" class="original">原图</span>
              <span v-show="split > 0 && split <= 65" class="result">像素画</span>
              <input v-model.number="split" class="compare" type="range" min="0" max="100"
                aria-label="拖动对比，左边原图，右边像素画" :aria-valuetext="'原图占 ' + split + '%'">
              <div v-show="split > 0 && split < 100" class="line" aria-hidden="true"><i><SiteIcon name="back" :size="14" /><SiteIcon name="arrow" :size="14" /></i></div>
            </template>
          </div>
          <span v-if="busy" role="status">正在读取图片…</span>
        </div>
        <div class="caption">
          <span>拖动对比</span>
          <button type="button" :disabled="!source" @click="split = split ? 0 : 40">{{ split ? '看成品' : '回到对比' }}</button>
          <button type="button" class="share" :disabled="busy || !source" @click="share">
            <SiteIcon :name="copied ? 'check' : 'copy'" :size="14" />{{ copied ? '链接已复制' : '复制配色链接' }}
          </button>
        </div>
        <small v-if="copied || manualLink" role="status">{{ manualLink ? '请手动复制。' : '已复制。' }}链接用湖景展示配色，不含本地图片。</small>
        <small v-else-if="snapshot">下载可保留调色后的画面。关闭后回到原实验。</small>
        <small v-else>可拖入 JPG、PNG、WebP，最大 20 MB。图片仅在本机处理。</small>
        <input v-if="manualLink" ref="manual" class="manual" :value="manualLink" aria-label="配色链接"
          readonly @click="$event.target.select()">
        <div v-if="error" class="error" role="alert">{{ error }}</div>
      </div>
      <div class="settings">
        <div class="row">
          <strong>调色板</strong>
          <button type="button" class="reset" @click="reset"><SiteIcon name="reset" :size="15" />重置参数</button>
        </div>
        <div class="palettes" role="group" aria-label="调色板">
          <button v-for="(item, i) in palettes" :key="item.name" type="button" :aria-pressed="choice === i" @click="choice = i">
            <span class="strip" :class="{ full: !item.colors.length }">
              <i v-for="color in item.colors" :key="color" :style="{ background: '#' + color }" />
            </span>
            {{ item.name }}
          </button>
        </div>
        <label class="resolution">
          <span class="row"><strong>长边格数</strong><output>{{ grid ? grid.width + ' × ' + grid.height : '…' }}</output></span>
          <input v-model.number="cells" type="range" :min="Math.min(24, maxCells)" :max="maxCells"
            :disabled="maxCells <= 24" aria-label="长边格数">
        </label>
        <label class="toggle">
          <input v-model="dither" type="checkbox" :disabled="!palette.length">
          有序抖色 <small>{{ palette.length ? '用交错的色点表现渐变' : '原色无需抖色' }}</small>
        </label>
        <label class="row export">
          <strong>导出倍率</strong>
          <select v-model.number="scale" aria-label="导出倍率">
            <option v-for="n in [1, 4, 8, 12]" :key="n" :value="n">{{ n }} 倍</option>
          </select>
        </label>
        <button type="button" class="download" :disabled="busy || !grid" @click="download">
          <SiteIcon name="upload" :size="18" />下载 PNG <span>{{ outputSize }}</span>
        </button>
      </div>
    </div>
    <div v-if="dragging" class="drop">松开鼠标，导入图片</div>
  </section>
</template>

<style scoped lang="scss">
.studio {
  position: relative;
  container-type: inline-size;
  margin: 1.2rem 0;
  border: 1px solid var(--vp-c-border);
  border-radius: 18px;
  box-shadow: var(--panel-shadow);
  background: var(--vp-c-bg-elv);
  color: var(--vp-c-text);
  line-height: 1.5;
  font-size: .92rem;
  font-variant-numeric: tabular-nums;
  scroll-margin-top: calc(var(--navbar-height) + 12px);
  * { box-sizing: border-box; }
}

.workbench {
  display: grid;
  grid-template-columns: minmax(0, 1fr) clamp(320px, 29%, 400px);
  gap: clamp(18px, 2.2cqw, 36px);
  padding: clamp(12px, 2.1cqw, 28px);
}
button, select, input {
  cursor: pointer;
  accent-color: var(--vp-c-accent-bg);
  font: inherit;
  color: inherit;
  margin: 0;
  &:disabled { cursor: default; opacity: .55; }
  &:focus-visible { outline: 2px solid var(--vp-c-accent); outline-offset: 2px; }
}
button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  background: none;
  border: 0;
  padding: 0;
  min-height: 36px;
  font-weight: 550;
  border-radius: 9px;
  &:hover:not(:disabled) { color: var(--vp-c-accent); }
}
.row, .caption, .sources {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 6px;
}
small, .caption, .reset {
  color: var(--vp-c-text-mute);
  font-size: .84rem;
}
.sources {
  margin-bottom: 12px;
  [role=group] { display: flex; gap: 4px; }
  button { padding-inline: 12px; border: 1px solid transparent; }
  .open-file { border-color: var(--vp-c-border); }
}
.studio button[aria-pressed=true] {
  border-color: var(--vp-c-accent);
  color: var(--vp-c-accent);
  background: color-mix(in srgb, var(--vp-c-accent) 7%, transparent);
}
.frame {
  display: grid;
  place-items: center;
  position: relative;
  background: #121e37;
  min-height: 160px;
  border-radius: 12px;
  overflow: hidden;
  color: white;
  &.busy .picture { opacity: .45; }
  [role=status] { position: absolute; }
}
.picture {
  position: relative;
  width: min(100%, calc(clamp(480px, 66vh, 660px) * var(--ratio)));
  aspect-ratio: var(--ratio);
  background: repeating-conic-gradient(#dce0e8 0 25%, #f0f2f7 0 50%) 0 0 / 20px 20px;
  overflow: hidden;
  user-select: none;
  canvas, .compare {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
  }
  canvas:first-child { clip-path: inset(0 calc(100% - var(--split)) 0 0); }
  canvas + canvas { clip-path: inset(0 0 0 var(--split)); image-rendering: pixelated; }
  .original, .result {
    position: absolute;
    top: 10px;
    padding: 3px 9px;
    background: #08132bbf;
    border-radius: 7px;
    font-size: .78rem;
  }
  .original { left: 10px; }
  .result { right: 10px; }
  .compare {
    cursor: ew-resize;
    opacity: 0;
    z-index: 1;
    touch-action: pan-y;
    padding: 0;
  }
  &:has(:focus-visible) { outline: 3px solid white; outline-offset: -4px; }
}
.line {
  position: absolute;
  top: 0;
  bottom: 0;
  left: var(--split);
  width: 2px;
  transform: translateX(-1px);
  background: #fff;
  box-shadow: 0 0 6px #0a1b4355;
  i {
    display: flex;
    align-items: center;
    justify-content: center;
    position: absolute;
    top: 50%;
    left: 50%;
    transform: translate(-50%, -50%);
    width: 38px;
    height: 38px;
    background: white;
    color: #162541;
    border-radius: 50%;
    box-shadow: 0 2px 12px #0917335c;
  }
}
.caption {
  margin-top: 5px;
  gap: 12px;
  button { color: var(--vp-c-accent); }
  .share { margin-left: auto; }
}
.manual {
  width: 100%;
  background: var(--vp-c-bg);
  border: 1px solid var(--vp-c-border);
  border-radius: 6px;
  padding: 6px;
  cursor: text;
}
.settings { display: flex; flex-direction: column; gap: 12px; }
.palettes {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 10px;
  button { flex-direction: column; padding: 8px; border: 1px solid var(--vp-c-border); font-size: .86rem; }
}
.strip {
  display: flex;
  width: 100%;
  height: 22px;
  border-radius: 5px;
  overflow: hidden;
  i { flex: 1; }
  &.full { background: linear-gradient(115deg, #8142d2, #4b90ed, #53c7a4, #f5de68, #ff727f); }
}
.resolution {
  margin-top: 8px;
  output { color: var(--vp-c-accent); font-weight: 650; }
  input { width: 100%; height: 32px; display: block; }
}
.toggle {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  align-items: center;
  cursor: pointer;
  input { width: 17px; height: 17px; }
}
.export {
  border-top: 1px solid var(--vp-c-border);
  margin-top: 6px;
  padding-top: 16px;
  select { background: var(--vp-c-bg); border: 1px solid var(--vp-c-border); border-radius: 8px; padding: 5px 10px; }
}
button.download {
  background: var(--vp-c-accent-bg);
  color: var(--vp-c-accent-text);
  min-height: 46px;
  span { font-size: .86rem; margin-left: 4px; }
  svg { transform: rotate(180deg); }
  &:hover:not(:disabled) { color: var(--vp-c-accent-text); filter: brightness(1.1); }
}
.drop {
  position: absolute;
  inset: 0;
  z-index: 2;
  display: grid;
  place-items: center;
  border: 2px dashed var(--vp-c-accent);
  border-radius: inherit;
  background: color-mix(in srgb, var(--vp-c-bg-elv) 94%, transparent);
  font-size: 1.2rem;
}
.error { margin-top: 8px; color: var(--vp-c-red-1, #c73542); }
@container (max-width: 890px) {
  .workbench { grid-template-columns: minmax(0, 1fr); gap: 12px; }
  .settings { gap: 8px; }
  .palettes { grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 6px; }
  .palettes button { padding: 5px; }
  .strip { height: 16px; }
  .resolution { margin-top: 4px; }
  .export { padding-top: 10px; }
  .picture { width: min(100%, calc(50vh * var(--ratio))); }
}
@container (max-width: 420px) {
  .sources button { padding-inline: 7px; font-size: .82rem; gap: 4px; }
  .frame { min-height: 120px; }
  small, .caption { font-size: .76rem; }
}
</style>

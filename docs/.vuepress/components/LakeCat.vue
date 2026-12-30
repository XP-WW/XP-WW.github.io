<script setup>
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { award } from './cabin.js'
import { catKey, catState, interactCat } from './lakeCat.js'
import SiteIcon from './SiteIcon.vue'

defineProps({ still: Boolean })
const emit = defineEmits(['close'])
const dialog = ref(null)
const field = ref(null)
const cat = ref(catState())
const temporary = ref(false)
const position = ref(50)
const action = ref('')
const feedback = ref('')
const hint = computed(() => {
  if (cat.value.sleeping) return '睡得正香，叫醒小猫再一起玩吧。'
  if (cat.value.follow) return '在木桥上移动鼠标、轻点或用左右键带我散步。'
  if (cat.value.hearts < 3) return '摸摸或喂食攒到 3 颗心，解锁跟随。'
  if (cat.value.hearts < 6) return '已解锁跟随，攒到 6 颗心再领一条小围巾。'
  return '亲密度已满。试试跟随，或换上小围巾吧。'
})
let timer

function restore(event) {
  if (event?.key && event.key !== catKey) return
  try {
    cat.value = catState(JSON.parse(localStorage.getItem(catKey)))
  } catch {
    temporary.value = true
  }
}

function interact(type) {
  const before = cat.value.hearts
  cat.value = interactCat(cat.value, type)
  try {
    localStorage.setItem(catKey, JSON.stringify(cat.value))
    temporary.value = false
  } catch { temporary.value = true }
  clearTimeout(timer)
  action.value = type
  feedback.value = ({
    pet: '呼噜噜，耳朵后面也要摸！',
    feed: '小鱼干，咔嚓咔嚓！',
    sleep: cat.value.sleeping ? '嘘，小猫睡着了。' : '伸个懒腰，早安！',
    scarf: cat.value.scarf ? '戴上围巾，去湖边吹风。' : '收好围巾啦。',
    follow: cat.value.follow ? '' : '在这里等你。',
  })[type]
  if (before === 2 && cat.value.hearts === 3) feedback.value = '解锁跟随！点「跟随」带我散步吧。'
  if (before === 5 && cat.value.hearts === 6) feedback.value = '收到满心礼物，围巾戴好啦！'
  if (type === 'follow' && cat.value.follow) field.value.focus({ preventScroll: true })
  timer = setTimeout(() => { action.value = feedback.value = '' }, 1700)
  award('cat')
}

function move(x) {
  if (cat.value.follow) position.value = Math.min(78, Math.max(22, x))
}

function point(event) {
  if (!cat.value.follow || !event.isPrimary) return
  const rect = field.value.getBoundingClientRect()
  move((event.clientX - rect.left) / rect.width * 100)
}

onMounted(() => {
  restore()
  dialog.value.showModal()
  window.addEventListener('storage', restore)
})
onBeforeUnmount(() => {
  clearTimeout(timer)
  window.removeEventListener('storage', restore)
})
</script>

<template>
  <dialog class="cat-house" :class="{ still }" ref="dialog" aria-label="湖畔小猫" @close="emit('close')"
    @click.self="dialog.close()">
    <div>
      <header>
        <h2>湖畔小猫</h2>
        <button class="close" type="button" autofocus aria-label="关闭养猫" @click="dialog.close()">
          <SiteIcon name="close" />
        </button>
      </header>
      <div ref="field" class="field" :class="{ following: cat.follow }"
        :tabindex="cat.follow ? 0 : -1" role="group" aria-label="湖边木桥，开启跟随后可用左右方向键移动小猫"
        @pointerdown="point" @pointermove="point" @keydown.left.prevent="move(position - 6)" @keydown.right.prevent="move(position + 6)">
        <svg class="kitten" :class="{ sleeping: cat.sleeping }" :style="{ left: position + '%' }"
          viewBox="0 0 48 44" shape-rendering="crispEdges" role="img" :aria-label="cat.sleeping ? '蜷成一团的橘猫' : '坐在木桥上的橘猫'">
          <path fill="#2e182b66" d="M5 40h37v2H5zM11 39h26v4H11z" />
          <g class="tail" v-if="!cat.sleeping">
            <path fill="#482b36" d="M30 35h6v-4h-1v-5h2v-2h5v2h2v6h1v4h-2v3h-3v2H30z"/>
            <path fill="#ec8133" d="M32 37h6v-7h-1v-3h4v1h1v5h1v2h-2v3h-2v1h-7z"/>
            <path fill="#fff4d8" d="M37 26h4v1h1v3h-5z"/>
            <path fill="#a74f29" d="M38 32h4v2h-4zM37 36h2v3h-2z"/>
          </g>
          <g :transform="cat.sleeping ? 'translate(0 8) scale(1 .8)' : ''">
            <path fill="#482b36" d="M12 23h20v5h3v5h2v7H8v-7h2v-5h2z"/>
            <path fill="#f49842" d="M14 24h16v5h3v5h2v4H10v-4h2v-5h2z"/>
            <path fill="#d16930" d="M12 29h5v2h-5zM28 29h5v2h-5zM10 34h5v2h-5zM30 34h5v2h-5z"/>
            <path fill="#fff6e2" d="M16 25h13v7h-2v6h-9v-6h-2zM11 36h5v2h-5zM29 36h5v2h-5z"/>
            <path fill="#482b36" d="M16 34h2v5h-2zM27 34h2v5h-2zM22 35h1v4h-1z"/>
            <g v-if="cat.scarf">
              <path fill="#722447" d="M10 24h24v5h-5v6h-6v-6H10z" />
              <path fill="#fb4359" d="M11 25h22v3H11zM24 28h4v6h-4z" />
              <path fill="#ffdd8e" d="M24 31h4v1h-4z" />
            </g>
            <g class="head" :class="{ cuddled: action === 'pet' || action === 'feed' }">
              <path fill="#482b36" d="M8 6h4v1h2v2h3v2h10V9h3V7h2V6h4v11h2v6h-2v2h-3v2H11v-2H8v-2H6v-6h2z"/>
              <path fill="#ffab4b" d="M10 8h2v1h2v2h2v2h12v-2h2V9h2V8h2v10h2v4h-2v2h-3v1H13v-1h-3v-2H8v-4h2z"/>
              <path fill="#ffcd76" d="M16 13h12v1H16zM10 9h1v5h-1zM33 9h1v5h-1z"/>
              <path fill="#d75c3d" d="M11 11h1v1h1v1h1v1h-3zM33 11h-1v1h-1v1h-1v1h3z"/>
              <path fill="#bb562d" d="M17 13h2v3h-2zM21 13h2v4h-2zM25 13h2v3h-2zM10 16h3v2h-3zM31 16h3v2h-3z"/>
              <path fill="#fff7dc" d="M20 18h4v2h3v2h7v2h-3v1H13v-1h-3v-2h7v-2h3z"/>
              <path v-if="cat.sleeping" fill="#482b36" d="M13 19h1v1h4v-1h1v2h-6zM25 19h1v1h4v-1h1v2h-6z"/>
              <path v-else-if="action === 'pet' || action === 'feed'" fill="#482b36" d="M13 19h1v-1h4v1h1v2h-1v-1h-4v1h-1zM25 19h1v-1h4v1h1v2h-1v-1h-4v1h-1z"/>
              <g v-else class="eyes">
                <path fill="#382339" d="M14 17h3v4h-3zM27 17h3v4h-3z"/>
                <path fill="white" d="M14 17h1v1h-1zM27 17h1v1h-1z"/>
              </g>
              <path fill="#ef7c68" d="M10 20h3v2h-3zM31 20h3v2h-3zM21 21h2v1h-2z"/>
              <path fill="#482b36" d="M21 22h2v1h-2zM19 23h2v1h-2zM23 23h2v1h-2zM3 20h6v1H3zM35 20h6v1h-6z"/>
            </g>
          </g>
          <path v-if="cat.sleeping" fill="#f49842" stroke="#482b36" d="M34 34h6v6H18v-3h2v-1h14z"/>
          <g v-if="cat.sleeping" fill="#ecf7ff"><path d="M30 11h6v2h-2v1h-1v1h3v2h-6v-2h1v-1h1v-1h-2zM37 1h8v2h-1v1h-1v1h-1v1h-1v1h4v2h-8V7h1V6h1V5h1V4h1V3h-4z"/></g>
          <path v-else-if="action === 'pet'" class="reward" fill="#ff5873" stroke="white" stroke-width=".65"
            d="M18 2h1V1h3v1h1V1h3v1h1v3h-1v1h-1v1h-1v1h-3V7h-1V6h-1V5h-1z"/>
          <g v-else-if="action === 'feed'" class="reward">
            <path fill="#73e1ff" stroke="#233c72" d="M15 4h1V3h2V2h6v1h2v1h1V3h2V2h1v7h-1V8h-2V7h-1v1h-2v1h-6V8h-2V7h-1z"/>
            <path fill="#152a49" d="M18 4h1v2h-1z"/>
          </g>
        </svg>
      </div>
      <div class="care">
        <div class="love" :aria-label="'亲密度 ' + cat.hearts + ' / 6'" role="img">
          亲密度
          <svg v-for="n in 6" :key="n" :class="{ full: cat.hearts >= n }" width="18" height="16" viewBox="0 0 11 9" aria-hidden="true">
            <path fill="currentColor" d="M1 1h1V0h2v1h1v1h1V1h1V0h2v1h1v1h1v2h-1v1H9v1H8v1H7v1H6v1H5V8H4V7H3V6H2V5H1V4H0V2h1z" />
          </svg>
          <span>{{ cat.hearts }} / 6</span>
        </div>
        <p role="status">{{ feedback || hint }}</p>
        <div class="choices">
          <button type="button" :disabled="cat.sleeping" @click="interact('pet')">摸摸</button>
          <button type="button" :disabled="cat.sleeping" @click="interact('feed')">喂食</button>
          <button type="button" @click="interact('sleep')">{{ cat.sleeping ? '叫醒' : '睡觉' }}</button>
          <button type="button" :disabled="cat.sleeping || cat.hearts < 3" :aria-pressed="cat.follow" @click="interact('follow')">跟随</button>
          <button type="button" :disabled="cat.hearts < 6" :aria-pressed="cat.scarf" @click="interact('scarf')">围巾</button>
        </div>
        <small v-if="temporary">本机暂时无法保存，关闭后进度可能丢失。</small>
      </div>
    </div>
  </dialog>
</template>

<style scoped lang="scss">
.cat-house {
  margin: auto;
  border: none;
  padding: 0;
  width: min(496px, 100% - 24px);
  max-width: none;
  max-height: 94dvh;
  overscroll-behavior: contain;
  color: var(--vp-c-text);
  background: var(--vp-c-bg-elv);
  border-radius: 20px;
  &::backdrop { background: #05162da8; backdrop-filter: blur(5px); }
  header, .love { display: flex; align-items: center; }
  header { padding: 8px 12px 8px 20px; justify-content: space-between; }
  h2 { font-size: 1.18rem; }
  button { font: inherit; color: inherit; border: 0; background: transparent; cursor: pointer; padding: 0; }
  .close { display: grid; place-items: center; height: 42px; width: 42px; border-radius: 50%; }
  .close:hover { background: var(--vp-c-bg-soft); }
  :focus-visible { outline: 2px solid var(--vp-c-accent); outline-offset: 2px; }
}
.field {
  position: relative;
  height: clamp(160px, 30dvh, 240px);
  isolation: isolate;
  overflow: hidden;
  background: #20437a;
  &.following { cursor: crosshair; touch-action: pan-y; }
  &:focus-visible { outline: 2px dashed white; outline-offset: -4px; }
  &::before {
    content: ''; position: absolute; inset: -3px;
    background: var(--scenery) 20% 55% / auto 110% no-repeat;
    filter: blur(1.3px) brightness(.8);
  }
  &::after {
    content: ''; position: absolute; left: 0; right: 0; bottom: 0; height: 24%; z-index: 0;
    border-top: 3px solid #ffe39c;
    background: repeating-linear-gradient(100deg, transparent 0 40px, #61292177 40px 43px),
      linear-gradient(#d28a54, #ba7047 38%, #49283d 39% 46%, #7a3d40 46% 57%, #9c5035 57% 68%, #673338 69%);
  }
}
.kitten {
  z-index: 1; width: min(44%, 178px); height: auto; max-height: 84%; position: absolute; bottom: 14%;
  transform: translateX(-50%); transition: left .35s ease-out; pointer-events: none;
  .tail { transform-origin: 31px 38px; animation: wag 2.3s steps(5) infinite alternate; }
  .head { transform-origin: center; animation: breathe 2.5s steps(3) infinite alternate; }
  .eyes { transform-origin: 22px 19px; animation: blink 4s steps(1) infinite; }
  .cuddled { animation: cuddle .45s steps(3); }
  &.sleeping .head { transform: translateY(6px); animation: none; }
  .reward { animation: cuddle .5s steps(3) infinite alternate; }
}
.still .kitten {
  transition: none;
  * { animation: none; }
}
@keyframes blink { 96% { transform: scaleY(.25); } }
@keyframes wag { to { transform: rotate(9deg); } }
@keyframes breathe { to { transform: translateY(1px); } }
@keyframes cuddle { 55% { transform: translateY(-1px); } }
.care { padding: clamp(12px, 4vw, 22px); }
.love {
  gap: 5px;
  font-size: .92rem;
  font-weight: 650;
  svg { color: var(--vp-c-border); }
  svg:first-child { margin-left: 4px; }
  .full { color: #fe5572; }
  span { margin-left: auto; font-size: .85rem; color: var(--vp-c-text-subtle); }
}
p, small { color: var(--vp-c-text-mute); }
p { font-size: .9rem; margin: 12px 0; line-height: 1.6; }
small { display: block; margin-top: 12px; }
.choices {
  display: grid;
  grid-template-columns: repeat(5, 1fr);
  gap: clamp(5px, 1vw, 10px);
  button {
    height: 44px;
    background: var(--vp-c-bg-soft);
    font-size: .9rem;
    font-weight: 600;
    border-radius: 12px;
    &:hover:enabled { background: var(--vp-c-accent-soft); color: var(--vp-c-accent); }
    &[aria-pressed=true] { color: var(--vp-c-accent-text); background: var(--vp-c-accent-bg); }
    &:disabled { opacity: .45; cursor: default; }
  }
}
@media(max-width: 450px) { p { min-height: 3.2em; margin-bottom: 6px; } }
</style>

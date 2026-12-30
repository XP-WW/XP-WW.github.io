<script setup>
import { computed, defineAsyncComponent, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { RouteLink, useRoute, useRouter, withoutScrollRestoration } from 'vuepress/client'
import { useDarkMode } from 'vuepress-theme-hope/client'
import LakeLights from './LakeLights.vue'
import LakeWeather from './LakeWeather.vue'
import LakeWeatherPicker from './LakeWeatherPicker.vue'
import { useLakeScenery } from './useLakeScenery.js'
import SiteIcon from './SiteIcon.vue'

const emit = defineEmits(['play'])
const LakeCat = defineAsyncComponent(() => import('./LakeCat.vue'))
const route = useRoute()
const router = useRouter()
const petting = ref(false)
const { isDarkMode, status } = useDarkMode()
const banner = ref(null)
const cat = ref(null)
const card = ref(null)
const visible = ref(true)
const { paused, toggleMotion, weather, selectWeather, season, seasonChoice, selectSeason } = useLakeScenery()
const clock = ref('')
const open = ref(false)
const index = ref(0)
const stops = [
  { title: '谁是卧底？', text: '四只猫，谁拿到了不同的词？', action: '试玩一局' },
  { title: '带走一抹湖色', text: '点选颜色，查看色值和色阶。' },
  { title: '翻翻苏禾的相册', text: '去看看苏禾镜头里的日常。', action: '看照片', link: '/photos.html' },
  { title: '从成都出发', text: '点亮的市州里，哪一处离成都最远？', action: '看足迹', link: '/footprints.html' },
  { title: '给湖畔换个颜色', text: '试试用四种绿色画出这片湖。', action: '画像素画', link: '/tools/pixel.html?tone=green' },
]
const stop = computed(() => stops[index.value])
const colors = computed(() => isDarkMode.value
  ? ['293983', '577fee', '9dbbff', 'f39a69', 'ffe298']
  : ['1371d8', '00bede', '8cdbff', '83bc37', 'ffab42'])

function dismiss() {
  open.value = false
  cat.value.focus({ preventScroll: true })
}

function closePet() {
  petting.value = false
  if (route.path === '/' && route.query.cat === '1') {
    router.replace(withoutScrollRestoration({
      path: route.path, query: { ...route.query, cat: undefined }, hash: route.hash,
    }))
  }
}

function closeOutside(event) {
  if (open.value && !card.value.contains(event.target) && !cat.value.contains(event.target)) {
    open.value = false
  }
}

let observer
let timer
onMounted(() => {
  watch(() => route.query.cat, value => {
    petting.value = value === '1'
    if (petting.value) open.value = false
  }, { immediate: true })
  const time = new Intl.DateTimeFormat('zh-CN', { timeZone: 'Asia/Shanghai', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
  function tick() {
    clock.value = time.format(new Date())
    timer = setTimeout(tick, 60000 - Date.now() % 60000)
  }
  tick()
  observer = new IntersectionObserver(([entry]) => { visible.value = entry.isIntersecting })
  observer.observe(banner.value)
  document.addEventListener('pointerdown', closeOutside)
  document.addEventListener('focusin', closeOutside)
})
onBeforeUnmount(() => {
  clearTimeout(timer)
  observer?.disconnect()
  document.removeEventListener('pointerdown', closeOutside)
  document.removeEventListener('focusin', closeOutside)
})
</script>

<template>
  <header ref="banner" class="welcome" :class="{ still: paused || !visible, exploring: open }">
    <LakeWeather v-if="weather !== 'clear' || season !== 'off'" :weather="weather" :season="season" :still="paused || !visible" />
    <div class="welcome-copy">
      <div class="where"><SiteIcon name="pin" :size="16" />成都 <time>{{ clock }}</time></div>
      <h1>你好，我是<span>苏禾</span><svg class="twinkle" viewBox="0 0 24 24" aria-hidden="true">
        <path fill="#ffbd34" d="M9 3h2v4h2v2h4v2h-4v2h-2v4H9v-4H7v-2H3V9h4V7h2z"/>
        <path fill="#ffdc71" d="M9 8h2v1h1v2h-1v1H9v-1H8V9h1zm10 5h1v3h3v1h-3v3h-1v-3h-3v-1h3zm0-12h1v2h2v1h-2v2h-1V4h-2V3h2z"/>
      </svg></h1>
      <p>全栈开发者，喜欢给自己写工具，<br />也给朋友们做聚会时能一起玩的游戏。</p>
      <div class="actions">
        <RouteLink class="site-button primary" to="/intro.html">
          关于我 <SiteIcon name="arrow" :size="18" />
        </RouteLink>
        <a class="site-button" href="https://github.com/XP-WW" target="_blank" rel="noopener noreferrer">
          <SiteIcon name="github" :size="18" /> GitHub
        </a>
      </div>
    </div>

    <div class="controls">
      <RouteLink to="/focus.html" class="focus-link" aria-label="湖畔专注">
        <SiteIcon name="timer" :size="17" /><span>湖畔</span>专注
      </RouteLink>
      <LakeWeatherPicker :weather="weather" :season="season" :choice="seasonChoice" @select="selectWeather" @season="selectSeason" />
      <button type="button" title="切换日夜主题" aria-label="切换日夜主题" @click="status = isDarkMode ? 'light' : 'dark'">
        <SiteIcon class="sun" name="sun" :size="18" /><SiteIcon class="moon" name="moon" :size="18" />
      </button>
      <button class="motion" type="button" :title="paused ? '播放湖景动效' : '暂停湖景动效'"
        :aria-label="paused ? '播放湖景动效' : '暂停湖景动效'" @click="toggleMotion">
        <SiteIcon :name="paused ? 'play' : 'pause'" :size="17" />
      </button>
    </div>

    <div class="lake">
      <div class="scene" @keydown.esc="dismiss">
        <LakeLights v-if="weather === 'clear'" :still="paused || !visible" />
        <button ref="cat" class="cat" type="button" aria-label="跟小猫逛逛" aria-controls="cat-guide"
          :aria-expanded="open" @click="open = !open">
          <span v-if="!open" aria-hidden="true">
            跟我逛逛
          </span>
        </button>
        <button v-if="!open" type="button" class="pet" aria-label="养猫" aria-haspopup="dialog" @click="petting = true">
          <svg viewBox="0 0 11 9" width="14" height="12" aria-hidden="true">
            <path fill="#ff596a" d="M1 1h1V0h2v1h1v1h1V1h1V0h2v1h1v1h1v2h-1v1H9v1H8v1H7v1H6v1H5V8H4V7H3V6H2V5H1V4H0V2h1z"/>
            <path fill="white" d="M2 2h2v1H2z"/>
          </svg>养猫
        </button>
        <div v-show="open" id="cat-guide" ref="card" class="guide" role="group" aria-label="小猫推荐">
          <button type="button" class="dismiss" aria-label="关闭推荐" @click="dismiss"><SiteIcon name="close" :size="17" /></button>
          <div aria-live="polite">
            <strong>{{ stop.title }}</strong>
            <p>{{ stop.text }}</p>
          </div>
          <div class="guide-actions">
            <RouteLink v-if="stop.link" class="site-button primary" :to="stop.link">{{ stop.action }}</RouteLink>
            <button v-else-if="stop.action" type="button" class="site-button primary" aria-haspopup="dialog" @click="dismiss(); emit('play')">
              <SiteIcon name="play" :size="14" />{{ stop.action }}
            </button>
            <div v-else class="swatches">
              <RouteLink v-for="hex in colors" :key="hex" :to="'/tools/color.html?hex=' + hex"
                :title="'#' + hex" :aria-label="'查看颜色 #' + hex">
                <span :style="{ backgroundColor: '#' + hex }" />
              </RouteLink>
            </div>
            <button type="button" class="next" @click="index = (index + 1) % stops.length">换一个<SiteIcon name="arrow" :size="14" /></button>
          </div>
        </div>
      </div>
    </div>
  </header>
  <LakeCat v-if="petting" :still="paused" @close="closePet" />
</template>

<style scoped lang="scss">
.welcome {
  --mist: #e8f6ff;
  --fade: linear-gradient(90deg, var(--mist), transparent 55%);
  position: relative;
  overflow: hidden;
  display: flex;
  align-items: center;
  min-height: clamp(334px, 27.5vw, 466px);
  border-radius: 22px;
  background: var(--mist);

  &::before {
    content: '';
    position: absolute;
    inset: 0;
    background: var(--fade), var(--scenery) right 55% / cover no-repeat;
  }

  button:not(.site-button) {
    border: 0;
    padding: 0;
    background: transparent;
    color: inherit;
    cursor: pointer;
  }

  button:focus-visible, a:focus-visible { outline: 3px solid var(--vp-c-accent); outline-offset: 2px; }
}

.welcome-copy {
  position: relative;
  z-index: 1;
  padding: 32px 0 32px 5.2%;
  color: #112544;

  .where {
    display: flex;
    align-items: center;
    gap: 5px;
    font-size: .89rem;
    font-weight: 550;
    color: #37516e;
    margin-bottom: 12px;
    time { margin-left: 4px; font-variant-numeric: tabular-nums; }
  }

  h1 {
    font-size: clamp(2.5rem, 4.1vw, 3.85rem);
    line-height: 1.25;
    letter-spacing: -.035em;
    color: inherit;
    span { color: var(--vp-c-accent); }
  }

  .twinkle { width: .88em; margin-left: .16em; vertical-align: .04em; }
  p {
    color: #37516e;
    margin: 15px 0 26px;
    font-size: clamp(1rem, 1.3vw, 1.2rem);
    line-height: 1.85;
    font-weight: 450;
  }
}

.controls {
  position: absolute;
  top: 18px;
  right: 18px;
  z-index: 4;
  display: flex;
  align-items: center;
  border-radius: 24px;
  background: rgb(6 23 50 / 62%);
  color: #fff;
  backdrop-filter: blur(12px);
  border: 1px solid #ffffff40;

  button {
    display: grid;
    place-items: center;
    width: 40px;
    height: 38px;
    border-radius: 50%;
    &:not(.site-button):hover { background: #ffffff25; }
  }
  .sun { display: none; }
  .focus-link {
    display: flex;
    align-items: center;
    height: 38px;
    padding: 0 10px 0 14px;
    border-radius: 24px;
    color: inherit;
    font-size: .85rem;
    font-weight: 600;
    svg { margin-right: 6px; }
    &:hover { background: #ffffff25; }
  }
}

.lake {
  position: absolute;
  z-index: 3;
  inset: 0;
  container-type: size;
  pointer-events: none;
}
.lake-weather { mask-image: linear-gradient(90deg, transparent 27%, black 57%); }

// 与原图同为 3:1。图层、猫的点击区和气泡始终在同一坐标系内裁剪。
.scene {
  position: absolute;
  width: max(100cqw, 300cqh);
  aspect-ratio: 3;
  top: 55%;
  right: 0;
  transform: translateY(-55%);
}

.cat {
  position: absolute;
  left: 77.3%;
  top: 66%;
  width: max(52px, 5%);
  height: max(48px, 21%);
  transform: translateX(-50%);
  border-radius: 40%;
  pointer-events: auto;

  span {
    display: flex;
    align-items: center;
    gap: 6px;
    position: absolute;
    bottom: calc(100% + 11px);
    left: 50%;
    background: #fff;
    border-radius: 0 12px 12px 0;
    padding: 0 11px;
    height: 36px;
    box-shadow: 0 4px 14px #05143240;
    color: #17243b;
    font-size: .8rem;
    font-weight: 650;
    white-space: nowrap;
    &::after {
      content: '';
      position: absolute;
      top: 100%;
      left: -6px;
      border: 6px solid transparent;
      border-top: 7px solid #fff;
    }
  }
  &:hover span { color: #255ed8; }
}

.welcome .pet:not(.site-button) {
  position: absolute;
  right: 22.7%;
  bottom: calc(34% + 11px);
  height: 36px;
  display: flex;
  gap: 6px;
  align-items: center;
  pointer-events: auto;
  padding: 0 11px;
  background: #fff;
  color: #17243b;
  box-shadow: -4px 3px 12px #05143229;
  border-radius: 12px 0 0 12px;
  font-size: .8rem;
  font-weight: 650;
  &::after { content: ''; position: absolute; right: 0; width: 1px; height: 16px; background: #dce1ec; }
  &:hover { color: #255ed8; }
  svg { animation: pulse 2.4s ease-in-out infinite; }
}

.guide {
  position: absolute;
  right: calc(22.7% - 65px);
  bottom: calc(34% + 14px);
  width: min(282px, 100cqw - 24px);
  padding: 18px;
  border-radius: 16px;
  box-shadow: 0 6px 38px #05143242;
  background: var(--vp-c-bg-elv);
  color: var(--vp-c-text);
  pointer-events: auto;

  &::after {
    content: '';
    position: absolute;
    bottom: -8px;
    right: 57px;
    width: 16px;
    height: 16px;
    background: inherit;
    transform: rotate(45deg);
  }
  .dismiss { position: absolute; top: 5px; right: 5px; width: 38px; height: 38px; }
  p { margin: 8px 0 14px; font-size: .88rem; color: var(--vp-c-text-mute); line-height: 1.55; }
  .guide-actions, .next, .swatches { display: flex; align-items: center; }
  .guide-actions { justify-content: space-between; gap: 6px; }
  .site-button { font-size: .85rem; min-height: 36px; padding-inline: 14px; gap: 6px; }
  .next { gap: 5px; min-height: 36px; font-size: .83rem; white-space: nowrap; }
  .next:hover, .dismiss:hover { color: var(--vp-c-accent); }
  .swatches {
    overflow: hidden;
    border-radius: 8px;
    span { display: block; width: clamp(24px, 8vw, 32px); height: 36px; }
    a:hover, a:focus-visible { outline: 2px solid white; outline-offset: -3px; }
  }
}

[data-theme='dark'] .welcome {
  --mist: #071535;
  .welcome-copy { color: #fff; }
  .where, .welcome-copy p { color: #e0eaff; }
  .sun { display: block; }
  .moon { display: none; }
}

.welcome.still .pet:not(.site-button) svg { animation-play-state: paused; }

@keyframes pulse { 12%, 32% { transform: scale(1.18); } 22%, 42% { transform: none; } }
@media (prefers-reduced-motion: reduce) {
  .controls .motion { display: none; }
}

@media (min-width: 720px) and (max-width: 1040px) {
  .welcome { --fade: linear-gradient(90deg, var(--mist) 22%, color-mix(in srgb, var(--mist) 82%, transparent) 44%, transparent 72%); }
  .lake-weather { mask-image: linear-gradient(90deg, transparent 43%, black 66%); }
  .lights { mask-image: linear-gradient(90deg, transparent 62%, black 72%); position: absolute; inset: 0; }
}
@media (max-width: 940px) {
  .guide { right: 12px; padding: 14px; }
  .guide::after { right: calc(68.1cqh - 20px); }
}
@media (max-width: 719px) {
  .welcome {
    display: block;
    min-height: 0;
    --art-height: clamp(172px, 52vw, 298px);
    --fade: linear-gradient(180deg, var(--mist), transparent 38%);
    padding-bottom: calc(var(--art-height) - 30px);
    border-radius: 17px;
  }
  .controls {
    top: 10px;
    right: 10px;
    background: var(--vp-c-bg-elv);
    color: var(--vp-c-text);
    border-color: var(--vp-c-border);
  }
  .lake, .welcome .lake-weather, .welcome::before {
    top: auto;
    height: var(--art-height);
  }
  .lake-weather { mask-image: linear-gradient(transparent, black 35%); }
  .welcome-copy {
    padding: 22px 20px 10px;
    .where { font-size: .82rem; margin-bottom: 16px; }
    h1 { font-size: clamp(1.72rem, 8vw, 2.6rem); }
    p { margin: 12px 0 18px; font-size: clamp(.85rem, 3.5vw, 1rem); }
  }
  .cat span, .welcome .pet:not(.site-button) { padding-inline: 9px; font-size: .75rem; }
}
@media (max-width: 550px) {
  .exploring .actions { visibility: hidden; }
  // 小屏上把两个按钮一起向左移开，气泡尖角仍然指向猫。
  .cat span { left: calc(50% - 42px); }
  .cat span::after { left: 36px; }
  .welcome .pet:not(.site-button) { right: calc(22.7% + 42px); }
  .controls .focus-link {
    padding: 0 4px 0 10px;
    span { display: none; }
  }
}
@media (max-width: 390px) {
  .controls {
    --weather-width: 34px;
    button { width: 34px; }
    .focus-link { font-size: .78rem; }
    .focus-link svg { display: none; }
  }
  .welcome-copy { padding-inline: 12px; }
}
</style>

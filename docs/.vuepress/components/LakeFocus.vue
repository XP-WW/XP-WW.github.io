<script setup>
import { computed, inject, onBeforeUnmount, onMounted, ref } from 'vue'
import { RouteLink } from 'vuepress/client'
import { useDarkMode } from 'vuepress-theme-hope/client'
import { focusKey, phases } from './focusTimer.js'
import FocusHistory from './FocusHistory.vue'
import LakeLights from './LakeLights.vue'
import LakeWeather from './LakeWeather.vue'
import LakeWeatherPicker from './LakeWeatherPicker.vue'
import { useLakeScenery } from './useLakeScenery.js'
import SiteIcon from './SiteIcon.vue'

const timer = inject(focusKey)
const ready = ref(false)
const music = computed(() => ready.value && timer.player)
const { status, isDarkMode } = useDarkMode()
const settings = ref(null)
const historyPanel = ref(null)
const minutes = ref([])
const { paused, toggleMotion, weather, selectWeather, season, seasonChoice, selectSeason } = useLakeScenery()
const fullscreen = ref(false)
const canExpand = ref(false)
const error = ref('')
const next = computed(() => timer.mode ? 0 : timer.rounds % 4 === 0 ? 2 : 1)
const startLabel = computed(() => {
  if (timer.running) return '暂停'
  if (!timer.left) return '开始' + phases[next.value]
  return timer.left < timer.total ? '继续' : '开始' + phases[timer.mode]
})

function edit() {
  minutes.value = [...timer.minutes]
  settings.value.showModal()
}

function syncFullscreen() {
  fullscreen.value = Boolean(document.fullscreenElement)
}

async function expand() {
  error.value = ''
  try {
    if (document.fullscreenElement) await document.exitFullscreen()
    else await document.documentElement.requestFullscreen()
  } catch { error.value = '浏览器未允许全屏，仍可在当前窗口计时。' }
}

onMounted(() => {
  ready.value = true
  canExpand.value = document.fullscreenEnabled
  document.addEventListener('fullscreenchange', syncFullscreen)
  syncFullscreen()
})
onBeforeUnmount(() => {
  if (document.fullscreenElement) document.exitFullscreen().catch(() => {})
  document.removeEventListener('fullscreenchange', syncFullscreen)
})
</script>

<template>
  <main id="main-content" class="focus">
    <div class="art" aria-hidden="true">
      <div class="scene"><LakeLights v-if="weather === 'clear'" :still="paused" /></div>
      <LakeWeather v-if="weather !== 'clear' || season !== 'off'" :weather="weather" :season="season" :still="paused" />
    </div>
    <header>
      <RouteLink to="/" class="back" aria-label="返回博客"><SiteIcon name="back" /></RouteLink>
      <h1>湖畔专注</h1>
      <div class="options">
        <button type="button" class="history" aria-label="专注记录" title="专注记录" aria-haspopup="dialog"
          @click="historyPanel.open()">
          <SiteIcon name="activity" /><span>专注记录</span>
        </button>
        <LakeWeatherPicker :weather="weather" :season="season" :choice="seasonChoice" @select="selectWeather" @season="selectSeason" />
        <button type="button" class="motion" :aria-label="paused ? '播放湖景动效' : '暂停湖景动效'"
          :title="paused ? '播放湖景动效' : '暂停湖景动效'" @click="toggleMotion">
          <SiteIcon :name="paused ? 'play' : 'pause'" />
        </button>
        <button type="button" title="切换日夜主题" aria-label="切换日夜主题" @click="status = isDarkMode ? 'light' : 'dark'">
          <SiteIcon class="sun" name="sun" /><SiteIcon class="moon" name="moon" />
        </button>
        <button v-if="canExpand" type="button" :title="fullscreen ? '退出全屏' : '进入全屏'"
          :aria-label="fullscreen ? '退出全屏' : '进入全屏'" @click="expand">
          <SiteIcon :name="fullscreen ? 'minimize' : 'fullscreen'" />
        </button>
      </div>
    </header>

    <section class="timer" aria-label="番茄钟">
      <div class="modes" role="group" aria-label="计时模式">
        <button v-for="(name, i) in phases" :key="name" type="button" :aria-pressed="timer.mode === i"
          :title="name + ' ' + timer.minutes[i] + ' 分钟'" @click="timer.mode !== i && timer.reset(i)">{{ name }}</button>
        <button type="button" title="设置时长" aria-label="设置时长" @click="edit"><SiteIcon name="adjust" :size="17" /></button>
      </div>
      <div class="digits" role="timer" :aria-label="phases[timer.mode] + '剩余 ' + timer.clock">{{ timer.clock }}</div>
      <div class="track"><div :style="{ transform: 'scaleX(' + (1 - timer.left / timer.total) + ')' }" /></div>
      <div class="count">
        <span v-if="timer.left" aria-hidden="true" class="dots">
          <i v-for="n in 4" :key="n" :class="{ done: n <= (timer.rounds && (timer.rounds % 4 || 4)) }" />
        </span>
        <span role="status">{{ !timer.left ? phases[timer.mode] + '结束 · ' : '' }}已完成 {{ timer.rounds }} 轮专注</span>
        <button type="button" class="forest-link" aria-haspopup="dialog" @click="historyPanel.open('forest')">
          <SiteIcon name="tree" :size="17" />专注森林
        </button>
      </div>
      <div class="actions">
        <button type="button" class="main-action" @click="!timer.left && timer.reset(next); timer.toggle()">
          <SiteIcon :name="timer.running ? 'pause' : 'play'" />{{ startLabel }}
        </button>
        <button type="button" title="重置计时" aria-label="重置计时" @click="timer.reset()"><SiteIcon name="reset" /></button>
      </div>
      <p v-if="error" role="status">{{ error }}</p>
    </section>

    <div class="soundbar">
      <div v-if="music" class="player">
        <button type="button" class="record" :aria-label="music.playing || music.waiting ? '暂停音乐' : '播放音乐'" @click="music.toggle">
          <SiteIcon :name="music.playing || music.waiting ? 'pause' : 'play'" :size="18" />
        </button>
        <div class="song">
          <strong>{{ music.track.name }}</strong>
          <span>{{ music.waiting ? '加载中…' : music.track.artist }}</span>
        </div>
        <button type="button" :aria-label="music.sound ? '静音' : '取消静音'" @click="music.toggleMute">
          <SiteIcon :name="music.sound ? 'volume' : 'muted'" :size="18" />
        </button>
        <input type="range" min="0" max="100" :value="Math.round(music.sound * 100)" aria-label="音量"
          @input="music.setVolume($event.target.valueAsNumber / 100)" />
        <label title="启用后，音乐随计时开始、暂停或结束">
          <input type="checkbox" :checked="timer.linked" @change="timer.linkMusic($event.target.checked)" />
          跟随计时
        </label>
      </div>
      <span v-if="music?.error" role="alert">{{ music.error }}</span>
    </div>

    <dialog ref="settings" aria-label="设置时长" @click.self="settings.close()">
      <form @submit.prevent="timer.configure(minutes); settings.close()">
        <h2>设置时长</h2>
        <label v-for="(name, i) in phases" :key="name">{{ name }}
          <input type="number" required min="1" max="120" v-model.number="minutes[i]" />分钟
        </label>
        <p>每四轮专注后建议长休。更改当前模式的时长会重置计时。</p>
        <div class="actions">
          <button type="button" @click="settings.close()">取消</button>
          <button type="submit">保存</button>
        </div>
      </form>
    </dialog>
    <FocusHistory ref="historyPanel" />
  </main>
</template>

<style scoped lang="scss">
.focus {
  --edge: clamp(22px, 4vw, 76px);
  --glass: rgb(9 27 58 / 53%);
  position: relative;
  isolation: isolate;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  align-items: start;
  min-height: 100vh;
  min-height: 100dvh;
  padding: clamp(20px, 4vh, 52px) var(--edge);
  gap: 30px;
  color: #fff;
  background: #152d51;
  &, * { box-sizing: border-box; }
  h1, h2 { color: inherit; margin: 0; border: 0; padding: 0; }
  h1 { font-weight: 620; font-size: 1.14rem; letter-spacing: .06em; }
  header, .options, .actions, .modes, .count, .dots, .player, label, button, a { display: flex; align-items: center; }
  header { width: 100%; gap: 13px; z-index: 1; }
  button, a {
    cursor: pointer;
    border: 0;
    background: transparent;
    border-radius: 40px;
    color: inherit;
    font: inherit;
    font-weight: 550;
    justify-content: center;
    height: 42px;
    min-width: 42px;
    padding: 0;
    &:hover { background: #ffffff24; }
  }
  :focus-visible { outline: 3px solid currentColor; outline-offset: 2px; }
  .options, .modes, .back, .actions > button, .player {
    background: var(--glass);
    backdrop-filter: blur(16px);
    box-shadow: inset 0 0 0 1px #ffffff35;
    border-radius: 40px;
  }
  .options { position: relative; margin-left: auto; padding: 2px; --weather-width: 42px; --weather-height: 42px; }
  .history { padding: 0 14px; gap: 6px; font-size: .88rem; }
  .modes { width: fit-content; padding: 4px; font-size: .93rem; }
  .modes button:not(:last-child) { padding: 0 clamp(16px, 2vw, 28px); }
  .modes button[aria-pressed=true] { background: #fff; color: #122e51; }
  .sun { display: none; }
  .back:hover, .actions > button:hover { background: #1b3e6b; }
  .actions { gap: 14px; }
  .actions button { min-width: 54px; height: 54px; }
  .actions .main-action {
    gap: 10px;
    background: #fff;
    color: #112f54;
    min-width: 168px;
    font-size: 1.04rem;
    font-weight: 660;
    &:hover { background: #dceeff; }
  }
}

.art {
  position: absolute;
  z-index: -1;
  inset: 0;
  overflow: hidden;
  container-type: size;
  &::after {
    position: absolute;
    inset: 0;
    content: '';
    background: linear-gradient(90deg, #081e41ce, #132b557a 40%, transparent 70%),
      linear-gradient(180deg, #061a3838, transparent 30%, transparent 70%, #06173152);
  }
}
.scene {
  position: absolute;
  width: max(100cqw, 300cqh);
  aspect-ratio: 3;
  top: 50%;
  left: 92%;
  transform: translate(-92%, -50%);
  background: var(--scenery) center / cover;
}

[data-theme='dark'] .focus {
  .sun { display: block; }
  .moon { display: none; }
  .art::after { background: linear-gradient(90deg, #03102dcc, #0c184a33 50%, transparent 75%); }
}

.timer {
  margin-left: 5vw;
  width: fit-content;
  text-shadow: 0 3px 20px #10245238;
}
.digits {
  margin: .1em 0 .15em -.045em;
  font: 580 clamp(6rem, min(12vw, 22vh), 13rem)/1.06 -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
  letter-spacing: -.025em;
  font-variant-numeric: tabular-nums;
}
.track {
  height: 3px;
  background: #ffffff41;
  border-radius: 3px;
  div { background: #ffdf8d; height: 100%; transform-origin: left; }
}
.count {
  font-size: .92rem;
  margin: 10px 0 clamp(18px, 4vh, 48px);
  gap: 12px;
  .forest-link {
    height: 36px;
    gap: 5px;
    padding: 0 12px;
    white-space: nowrap;
    font-size: .85rem;
    color: #d4ffdc;
    background: #0c283a8c;
    box-shadow: inset 0 0 0 1px #acfdc14d;
    &:hover { background: #123d50; }
  }
  .dots { gap: 5px; }
  i { border: 1px solid #ffffffc9; width: 9px; height: 9px; border-radius: 50%; }
  .done { background: #ffdf8d; border-color: #ffdf8d; }
}
.soundbar { min-height: 64px; max-width: 100%; }
.player {
  padding: 10px 20px 10px 10px;
  font-size: .84rem;
  .record {
    color: #fff;
    background: linear-gradient(#0c213a4d, #08173077), var(--scenery) 91% center / cover;
    box-shadow: 0 0 0 1px #ffffff4a;
  }
  .song {
    margin: 0 16px 0 12px;
    display: grid;
    gap: 2px;
    min-width: 0;
    strong, span { white-space: nowrap; text-overflow: ellipsis; overflow: hidden; }
    strong { font-size: .94rem; }
    span { font-size: .75rem; color: #eff4ff; }
  }
  input { cursor: pointer; accent-color: #ffdf8d; }
  input[type=range] { width: 80px; }
  label { margin-left: 20px; cursor: pointer; gap: 4px; white-space: nowrap; }
  input[type=checkbox] { width: 16px; height: 16px; }
}
dialog {
  padding: 0;
  width: min(360px, 92%);
  border: 0;
  border-radius: 22px;
  background: var(--vp-c-bg-elv);
  color: var(--vp-c-text);
  &::backdrop { background: #07132b99; }
  form { padding: 24px; }
  h2 { font-size: 1.3rem; margin-bottom: 16px; }
  label { gap: 10px; padding: 6px 0; }
  input { width: 92px; margin-left: auto; background: var(--vp-c-bg-soft); color: inherit; border: 1px solid var(--vp-c-border); border-radius: 10px; font: inherit; padding: 9px; }
  p { color: var(--vp-c-text-mute); font-size: .88rem; line-height: 1.6; }
  form .actions {
    justify-content: flex-end;
    button { height: 42px; padding: 0 20px; color: var(--vp-c-text); background: var(--vp-c-bg-soft); }
    button[type=submit] { background: var(--vp-c-accent-bg); color: white; }
    button:hover { box-shadow: inset 0 0 0 2px var(--vp-c-accent); }
  }
}
@media (max-aspect-ratio: 6/5) {
  .focus {
    align-items: center;
    --edge: clamp(14px, 4vw, 28px);
    padding-bottom: max(16px, env(safe-area-inset-bottom));
    background: #183863;
    .timer { margin: 0 auto auto; text-align: center; }
    .actions, .count { justify-content: center; }
    .modes { margin: auto; }
    .digits { font-size: min(29vw, 15vh); }
    .count { margin: 8px 0 15px; }
    .art { top: auto; height: min(62%, 125vw); }
    .art::after { background: linear-gradient(#183863, transparent 52%, transparent 78%, #06173188); }
    .scene { left: 89%; transform: translate(-89%, -50%); }
    .soundbar { margin-top: 14vh; }
  }
  [data-theme='dark'] .focus {
    background: #061434;
    .art::after { background: linear-gradient(#061434, transparent 52%, transparent 78%, #06173188); }
  }
}
@media (max-width: 510px) {
  .focus {
    gap: 24px;
    h1 { font-size: 1rem; }
    .options { --weather-width: 36px; }
    .options button { min-width: 36px; }
    .history { padding: 0; span { display: none; } }
    .modes button:not(:last-child) { padding: 0 14px; }
    .soundbar { width: 100%; }
    .player { padding-right: 15px; }
    .song { margin-right: auto; }
    .player label { margin-left: 0; }
    input[type=range] { display: none; }
  }
}
@media (max-width: 365px) {
  .focus h1 { position: absolute; clip-path: inset(50%); }
  .focus .count { font-size: .84rem; gap: 8px; }
  .focus .count .forest-link { padding: 0 9px; }
}
@media (max-height: 540px) and (min-aspect-ratio: 6/5) {
  .focus {
    gap: 12px;
    padding-block: 12px;
    .timer { margin-left: 0; }
    .digits { font-size: 18vh; }
    .count { margin: 8px 0 12px; }
    .modes button, .actions button { height: 36px; }
    .soundbar { min-height: auto; }
    .player { padding-block: 4px; }
  }
}
@media (prefers-reduced-motion: reduce) {
  .focus .motion { display: none; }
}
</style>

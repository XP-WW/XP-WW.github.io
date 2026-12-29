<script setup>
import { computed, inject, onBeforeUnmount, onMounted, ref } from 'vue'
import { focusKey } from './focusTimer.js'
import playlist from '../music/playlist.js'
import SiteIcon from './SiteIcon.vue'

const STORAGE_KEY = 'VUEPRESS_MUSIC_PLAYER'
const focus = inject(focusKey)
const modes = {
  all: { label: '列表循环', next: 'one' },
  one: { label: '单曲循环', next: 'none' },
  none: { label: '播完即停', next: 'all' },
}

const audioEl = ref(null)
const index = ref(0)
const track = computed(() => playlist[index.value])
const time = ref(0)
const length = ref(0)
const duration = computed(() => length.value || track.value?.duration || 0)
const volume = ref(0.8)
const muted = ref(false)
const sound = computed(() => muted.value ? 0 : volume.value)
const mode = ref('all')
const playing = ref(false)
const waiting = ref(false)
const showList = ref(false)
const error = ref('')
const progress = computed(() => duration.value ? 100 * time.value / duration.value : 0)
const singleTrack = playlist.length === 1
const modeHint = ref('')
let hintTimer

function clock(value) {
  return [Math.floor(value / 60), Math.floor(value % 60)]
    .map((part) => String(part).padStart(2, '0')).join(':')
}

let lastWrite = 0
function save() {
  lastWrite = Date.now()
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({
      index: index.value, time: time.value, volume: volume.value, muted: muted.value, loopMode: mode.value,
    }))
  } catch {
    // 浏览器禁用存储时仍可正常播放。
  }
}

onMounted(() => {
  if (!playlist.length) return
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY)) ?? {}
    if (Number.isInteger(saved.index) && playlist[saved.index]) index.value = saved.index
    if (Number.isFinite(saved.time) && saved.time > 0) time.value = saved.time
    if (Number.isFinite(saved.volume)) volume.value = Math.max(0, Math.min(1, saved.volume))
    muted.value = saved.muted === true
    if (Object.hasOwn(modes, saved.loopMode)) mode.value = saved.loopMode
  } catch {
    // 忽略损坏的旧记录。
  }
  applySound()
  // 湖畔专注与顶栏共享同一个 audio、播放位置和音量。
  focus.player = {
    track, playing, waiting, sound, error, toggle, play, pause: () => audioEl.value.pause(),
    toggleMute, setVolume,
  }
  window.addEventListener('pagehide', save)
})

onBeforeUnmount(() => {
  focus.player = null
  clearTimeout(hintTimer)
  window.removeEventListener('pagehide', save)
  audioEl.value?.pause()
})

// 只在请求播放时绑定音源。切换页面或关闭面板不销毁 audio。
async function play() {
  const audio = audioEl.value
  error.value = ''
  if (!audio.src || audio.error) audio.src = track.value.url
  waiting.value = true
  try {
    await audio.play()
  } catch (e) {
    if (e.name !== 'AbortError') fail()
  }
}

function fail() {
  waiting.value = playing.value = false
  error.value = '播放失败，请点击播放重试'
}

function toggle() {
  if (audioEl.value.paused) return play()
  audioEl.value.pause()
}

function onPause() {
  playing.value = waiting.value = false
  save()
}

function onReady() {
  const audio = audioEl.value
  if (!Number.isFinite(audio.duration)) return
  length.value = audio.duration
  if (time.value >= length.value) time.value = 0
  if (time.value > 0) audio.currentTime = time.value
}

function updateTime() {
  const audio = audioEl.value
  if (!audio.readyState) return
  time.value = audio.currentTime
  if (Date.now() - lastWrite >= 5000) save()
}

function seek(seconds) {
  time.value = Math.max(0, Math.min(duration.value, seconds))
  if (audioEl.value.readyState) audioEl.value.currentTime = time.value
}

function select(next, autoplay) {
  const audio = audioEl.value
  const target = (next + playlist.length) % playlist.length
  if (target !== index.value) {
    audio.pause()
    audio.removeAttribute('src')
    audio.load()
    index.value = target
    length.value = 0
    error.value = ''
  }
  seek(0)
  save()
  if (autoplay) play()
}

function changeTrack(step) {
  if (singleTrack || (step < 0 && time.value > 3)) {
    seek(singleTrack ? time.value + step * 10 : 0)
    save()
  } else {
    select(index.value + step, !audioEl.value.paused)
  }
}

function changeMode() {
  mode.value = modes[mode.value].next
  save()
  modeHint.value = modes[mode.value].label
  clearTimeout(hintTimer)
  hintTimer = setTimeout(() => { modeHint.value = '' }, 1600)
}

function ended() {
  select(index.value + (mode.value === 'all' ? 1 : 0), mode.value !== 'none')
}

function applySound() {
  audioEl.value.volume = volume.value
  audioEl.value.muted = muted.value || !volume.value
}

function setVolume(value) {
  muted.value = false
  volume.value = value
  applySound()
  save()
}

function toggleMute() {
  if (!volume.value) return setVolume(0.8)
  muted.value = !muted.value
  applySound()
  save()
}
</script>

<template>
  <div v-if="track" class="music-player" :class="{ playing }">
    <audio ref="audioEl" preload="none" @loadedmetadata="onReady" @timeupdate="updateTime"
      @playing="playing = true; waiting = false" @waiting="waiting = true"
      @pause="onPause" @ended="ended" @error="fail" />

    <div id="music-panel" popover="auto" class="mp-card" role="dialog" aria-label="音乐播放器">
      <div class="mp-head">
        <div class="album" aria-hidden="true">
          <div class="vinyl"></div>
          <div class="sleeve"><img v-if="track.cover" :src="track.cover" alt="" /></div>
        </div>
        <div class="info" aria-live="polite">
          <strong :title="track.name">{{ track.name }}</strong>
          <span :title="track.artist">{{ track.artist }}</span>
        </div>
        <button class="close" type="button" aria-label="收起播放器" popovertarget="music-panel" popovertargetaction="hide">
          <SiteIcon name="close" :size="17" />
        </button>
      </div>

      <div class="timeline">
        <input type="range" aria-label="播放进度" :aria-valuetext="clock(time) + ' / ' + clock(duration)"
          :disabled="!duration" :max="duration || 1" step="0.1" :value="time" :style="{ '--fill': progress + '%' }"
          @input="seek($event.target.valueAsNumber)" @change="save"
          @keydown.left.prevent="seek(time - 5); save()" @keydown.right.prevent="seek(time + 5); save()" />
        <div class="times">
          <span>{{ clock(time) }}</span>
          <span role="status">{{ error || (waiting ? '加载中…' : modeHint) }}</span>
          <span>{{ duration ? clock(duration) : '--:--' }}</span>
        </div>
      </div>

      <div class="controls">
        <button type="button" :title="modes[mode].label" :aria-label="modes[mode].label + '，切换播放模式'"
          @click="changeMode">
          <SiteIcon :name="mode === 'none' ? 'stopAfter' : 'repeat'" />
          <span v-if="mode === 'one'" class="single">1</span>
        </button>
        <button type="button" :aria-label="singleTrack ? '快退 10 秒' : '上一首'" @click="changeTrack(-1)">
          <SiteIcon :name="singleTrack ? 'skipSeconds' : 'skipTrack'" :size="24" class="reverse" />
          <span v-if="singleTrack" class="seconds" aria-hidden="true">10</span>
        </button>
        <button type="button" class="play" :aria-label="playing || waiting ? '暂停' : '播放'" @click="toggle">
          <svg viewBox="0 0 24 24" width="26" height="26" fill="currentColor" aria-hidden="true">
            <path v-if="playing || waiting" d="M5 5q0-1 1-1h3q1 0 1 1v14q0 1-1 1H6q-1 0-1-1zm9 0q0-1 1-1h3q1 0 1 1v14q0 1-1 1h-3q-1 0-1-1z"/>
            <path v-else d="M6.5 4.8q0-1.9 1.7-.9l12 7.1q1.6 1 0 2l-12 7.1q-1.7 1-1.7-.9z"/>
          </svg>
        </button>
        <button type="button" :aria-label="singleTrack ? '快进 10 秒' : '下一首'" @click="changeTrack(1)">
          <SiteIcon :name="singleTrack ? 'skipSeconds' : 'skipTrack'" :size="24" />
          <span v-if="singleTrack" class="seconds" aria-hidden="true">10</span>
        </button>
        <button type="button" :aria-label="showList ? '隐藏歌单' : '显示歌单'" title="播放列表"
          :aria-expanded="showList" aria-controls="music-list" @click="showList = !showList">
          <SiteIcon name="queue" :size="21" />
        </button>
      </div>

      <div class="volume">
        <button type="button" :aria-label="sound ? '静音' : '取消静音'" @click="toggleMute">
          <SiteIcon :name="sound ? 'volume' : 'muted'" :size="19" />
        </button>
        <input type="range" min="0" max="100" :value="Math.round(sound * 100)" :style="{ '--fill': sound * 100 + '%' }"
          aria-label="音量" @input="setVolume($event.target.valueAsNumber / 100)" />
        <span>{{ Math.round(sound * 100) }}%</span>
      </div>

      <section v-show="showList" id="music-list" aria-label="播放列表">
        <div class="list-heading"><strong>播放列表</strong><span>{{ playlist.length }} 首</span></div>
        <ol>
          <li v-for="(song, i) in playlist" :key="song.url">
            <button type="button" :aria-current="i === index ? 'true' : undefined"
              @click="i === index ? toggle() : select(i, true)">
              <SiteIcon v-if="i === index" :name="playing ? 'equalizer' : 'music'" :size="16" />
              <span v-else>{{ i + 1 }}</span>
              <strong>{{ song.name }}</strong>
              <span>{{ song.artist }}</span>
              <span v-if="song.duration">{{ clock(song.duration) }}</span>
            </button>
          </li>
        </ol>
      </section>
    </div>
  </div>
</template>

<style scoped lang="scss">
.mp-card {
  --pad: clamp(16px, 5vw, 22px);
  position: fixed;
  inset: calc(var(--navbar-height) + 10px) max(var(--site-inset), calc((100% - var(--site-width)) / 2)) auto auto;
  width: min(358px, 100% - 2 * var(--site-inset));
  max-height: calc(100dvh - var(--navbar-height) - 24px);
  overflow: auto;
  overscroll-behavior: contain;
  box-sizing: border-box;
  margin: 0;
  padding: var(--pad) var(--pad) 14px;
  border: 1px solid var(--vp-c-border);
  border-radius: 20px;
  color: var(--vp-c-text);
  background: radial-gradient(ellipse 100% 180px at top left, color-mix(in srgb, var(--vp-c-accent) 13%, transparent), transparent),
    var(--vp-c-bg-elv);
  box-shadow: 0 14px 48px -10px rgb(14 34 77 / 24%), 0 3px 12px rgb(14 34 77 / 6%);
  font-size: 14px;
  font-variant-numeric: tabular-nums;

  button {
    display: grid;
    place-items: center;
    position: relative;
    border: 0;
    padding: 0;
    border-radius: 50%;
    background: transparent;
    font: inherit;
    color: inherit;
    cursor: pointer;
    width: 38px;
    height: 38px;
    transition: background .15s, color .15s, transform .15s;
    &:hover, &[aria-expanded='true'] {
      color: var(--vp-c-accent);
      background: var(--vp-c-accent-soft);
    }
    &:active { transform: scale(.94); }
  }
  :focus-visible { outline: 2px solid var(--vp-c-accent); outline-offset: 2px; }
}

.mp-head, .times, .controls, .volume, .list-heading {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.album {
  position: relative;
  flex: none;
  width: 112px;
  height: 82px;
}

.sleeve, .vinyl {
  position: absolute;
  aspect-ratio: 1;
  box-shadow: 0 4px 12px #16294530;
}

.sleeve {
  height: 100%;
  border-radius: 10px;
  overflow: hidden;
  background: var(--scenery) 91% center / cover;
  img { width: 100%; height: 100%; object-fit: cover; }
}

.vinyl {
  height: 94%;
  top: 3%;
  right: 0;
  border-radius: 50%;
  background:
    radial-gradient(circle, #14182b 4%, var(--vp-c-accent-bg) 5% 30%, transparent 31%),
    conic-gradient(#fff0, #fff3 15%, #fff0 30% 52%, #fff3 67%, #fff0 80%),
    repeating-radial-gradient(#161c2c 0 1px, #2a3140 1.5px 2px);
  .playing & { animation: spin 7s linear infinite; }
}
@keyframes spin { to { transform: rotate(360deg); } }

.info {
  flex: 1;
  min-width: 0;
  margin: 0 20px;
  strong, span {
    display: block;
    text-overflow: ellipsis;
    overflow: hidden;
    white-space: nowrap;
  }
  strong { font-size: 22px; font-weight: 700; line-height: 1.4; }
  span { margin-top: 6px; font-size: 13px; color: var(--vp-c-text-mute); }
}

.mp-head .close {
  align-self: flex-start;
  width: 32px;
  height: 32px;
  margin: -9px -10px 0 0;
  color: var(--vp-c-text-subtle);
}

.timeline { margin-top: 14px; }
.times, .volume { color: var(--vp-c-text-subtle); font-size: 12px; }

input[type='range'] {
  display: block;
  width: 100%;
  height: 24px;
  margin: 0;
  padding: 0;
  cursor: pointer;
  appearance: none;
  background: linear-gradient(to right, var(--vp-c-accent) var(--fill), var(--vp-c-border) var(--fill)) center / 100% 4px no-repeat;

  @mixin thumb {
    appearance: none;
    box-sizing: border-box;
    width: 12px;
    height: 12px;
    border: 2px solid var(--vp-c-bg-elv);
    border-radius: 50%;
    background: var(--vp-c-accent);
    box-shadow: 0 1px 5px #17386942;
  }
  &::-webkit-slider-thumb { @include thumb; }
  &::-moz-range-thumb { @include thumb; }
  &:disabled { cursor: default; }
}

.controls {
  margin: 10px -6px;
  color: var(--vp-c-text-mute);
  .single { position: absolute; font-size: 10px; font-weight: 700; }
  .seconds { position: absolute; margin-top: 3px; font-size: 9px; font-weight: 650; }
  .reverse { transform: scaleX(-1); }
  .play {
    width: 52px;
    height: 52px;
    color: var(--vp-c-accent-text);
    background: var(--vp-c-accent-bg);
    box-shadow: 0 5px 14px color-mix(in srgb, var(--vp-c-accent-bg) 28%, transparent);
    &:hover { color: var(--vp-c-accent-text); background: var(--vp-c-accent-hover); }
  }
}

.volume {
  gap: 10px;
  margin-left: -8px;
  button { flex: none; width: 34px; height: 34px; }
  input { flex: 1; min-width: 0; }
  span { min-width: 36px; text-align: right; }
}

#music-list {
  border-top: 1px solid var(--vp-c-border);
  margin-top: 10px;
  padding-top: 14px;
  .list-heading span { color: var(--vp-c-text-subtle); font-size: 12px; }
  ol { list-style: none; max-height: 165px; overflow: auto; margin: 10px -6px 0; padding: 0; }
  button {
    grid-template-columns: 20px auto minmax(0, 1fr) auto;
    justify-items: start;
    gap: 10px;
    width: 100%;
    height: 42px;
    border-radius: 9px;
    padding: 0 10px;
    font-size: 13px;
    text-align: left;
    &[aria-current] { background: var(--vp-c-accent-soft); color: var(--vp-c-accent); }
    strong { max-width: 100px; }
    span { font-size: 12px; color: var(--vp-c-text-subtle); }
    span, strong { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 100%; }
  }
}

@media (max-width: 360px) {
  .album { width: 93px; height: 68px; }
  .info { margin: 0 12px; }
  .info strong { font-size: 19px; }
}
</style>

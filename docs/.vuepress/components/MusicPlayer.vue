<script setup>
// 迷你音乐播放器（全站左下角，跟随主题色）
//
// - 切页面不中断：注册为 rootComponents，挂在 Vue 应用根部
// - 状态持久化：歌单序号 / 音量 / 循环模式 / 播放进度存 localStorage
// - 浏览器自动播放策略：进入页面不自动播放，等用户点一次播放
// - 歌单在 docs/.vuepress/music/playlist.js 配置

import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import playlist from '../music/playlist.js'

const STORAGE_KEY = 'VUEPRESS_MUSIC_PLAYER'

const audioEl = ref(null)
const collapsed = ref(true)
const currentIndex = ref(0)
const playing = ref(false)
const currentTime = ref(0)
const duration = ref(0)
const volume = ref(0.8)
const loopMode = ref('all') // all 列表循环 | one 单曲循环 | none 播完即停
const showList = ref(false)

const current = computed(() => playlist[currentIndex.value] ?? null)
const progress = computed(() =>
  duration.value > 0 ? (currentTime.value / duration.value) * 100 : 0,
)

const LOOP_MODES = {
  all: { label: '列表循环', icon: '🔁' },
  one: { label: '单曲循环', icon: '🔂' },
  none: { label: '不循环', icon: '▶️' },
}

function formatTime(sec) {
  if (!Number.isFinite(sec)) return '00:00'
  const m = Math.floor(sec / 60)
  const s = Math.floor(sec % 60)
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
}

// ---------- 状态持久化 ----------

let saveTimer = null

function persist() {
  clearTimeout(saveTimer)
  saveTimer = setTimeout(() => {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        index: currentIndex.value,
        volume: volume.value,
        loopMode: loopMode.value,
        time: currentTime.value,
      }),
    )
  }, 300)
}

// ---------- 播放控制 ----------

function load(index, autoplay = false) {
  if (!playlist.length) return
  currentIndex.value = ((index % playlist.length) + playlist.length) % playlist.length
  const audio = audioEl.value
  audio.src = playlist[currentIndex.value].url
  audio.load()
  currentTime.value = 0
  duration.value = 0
  if (autoplay) {
    play()
  } else {
    persist()
  }
}

async function play() {
  if (!playlist.length) return
  try {
    await audioEl.value.play()
    playing.value = true
  } catch {
    // 浏览器拒绝自动播放等情况，保持暂停态
    playing.value = false
  }
}

function pause() {
  audioEl.value?.pause()
  playing.value = false
  persist()
}

function toggle() {
  if (playing.value) pause()
  else {
    if (!audioEl.value.src) load(currentIndex.value)
    play()
  }
}

function next(auto = false) {
  if (loopMode.value === 'one' && auto) {
    audioEl.value.currentTime = 0
    play()
    return
  }
  if (loopMode.value === 'none' && auto) {
    pause()
    audioEl.value.currentTime = 0
    return
  }
  load(currentIndex.value + 1, auto || playing.value)
}

function prev() {
  // 播放超过 3 秒时，上一首 = 回到本曲开头（常见播放器行为）
  if (currentTime.value > 3) {
    audioEl.value.currentTime = 0
    return
  }
  load(currentIndex.value - 1, playing.value)
}

function playAt(index) {
  load(index, true)
  showList.value = false
}

function cycleLoopMode() {
  loopMode.value = loopMode.value === 'all' ? 'one' : loopMode.value === 'one' ? 'none' : 'all'
  persist()
}

// ---------- 进度条 ----------

const progressBar = ref(null)

function seek(event) {
  if (!duration.value) return
  const rect = progressBar.value.getBoundingClientRect()
  const ratio = Math.min(Math.max((event.clientX - rect.left) / rect.width, 0), 1)
  audioEl.value.currentTime = ratio * duration.value
  currentTime.value = ratio * duration.value
  persist()
}

function onVolumeInput(event) {
  volume.value = Number(event.target.value)
  if (audioEl.value) audioEl.value.volume = volume.value
  persist()
}

// ---------- 生命周期 ----------

onMounted(() => {
  if (!playlist.length) return

  let saved = null
  try {
    saved = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null')
  } catch {
    saved = null
  }
  if (saved) {
    volume.value = typeof saved.volume === 'number' ? saved.volume : 0.8
    loopMode.value = ['all', 'one', 'none'].includes(saved.loopMode) ? saved.loopMode : 'all'
    currentIndex.value =
      Number.isInteger(saved.index) && saved.index >= 0 && saved.index < playlist.length
        ? saved.index
        : 0
    currentTime.value = typeof saved.time === 'number' ? saved.time : 0
  }

  const audio = audioEl.value
  audio.volume = volume.value
  audio.src = playlist[currentIndex.value].url

  audio.addEventListener('loadedmetadata', () => {
    duration.value = audio.duration
    // 恢复上次播放位置（仅恢复一次）
    if (currentTime.value > 0 && currentTime.value < (audio.duration ?? 0) - 1) {
      audio.currentTime = currentTime.value
    }
  })
  audio.addEventListener('timeupdate', () => {
    currentTime.value = audio.currentTime
    persist()
  })
  audio.addEventListener('ended', () => next(true))
  audio.addEventListener('error', () => {
    playing.value = false
  })
})

onBeforeUnmount(() => clearTimeout(saveTimer))
</script>

<template>
  <div v-if="playlist.length" class="music-player" :class="{ collapsed }">
    <audio ref="audioEl" preload="metadata" />

    <!-- 收起态：一条小药丸 -->
    <button
      v-if="collapsed"
      class="mp-pill"
      type="button"
      aria-label="展开音乐播放器"
      @click="collapsed = false"
    >
      <span class="mp-disc" :class="{ spinning: playing }" aria-hidden="true">
        <svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor">
          <path d="M12 3v10.55A4 4 0 1 0 14 17V7h4V3h-6z" />
        </svg>
      </span>
      <span class="mp-pill-title">{{ current?.name }}</span>
      <span class="mp-pill-play" @click.stop="toggle">
        <svg v-if="!playing" viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true">
          <path d="M8 5v14l11-7z" />
        </svg>
        <svg v-else viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true">
          <path d="M6 4h4v16H6V4zm8 0h4v16h-4V4z" />
        </svg>
      </span>
    </button>

    <!-- 展开态 -->
    <div v-else class="mp-card" role="dialog" aria-label="音乐播放器">
      <div class="mp-head">
        <span class="mp-disc" :class="{ spinning: playing }" aria-hidden="true">
          <img v-if="current?.cover" :src="current.cover" alt="" />
          <svg v-else viewBox="0 0 24 24" width="18" height="18" fill="currentColor">
            <path d="M12 3v10.55A4 4 0 1 0 14 17V7h4V3h-6z" />
          </svg>
        </span>
        <div class="mp-info">
          <p class="mp-name">{{ current?.name }}</p>
          <p class="mp-artist">{{ current?.artist }}</p>
        </div>
        <button class="mp-icon-btn" type="button" aria-label="收起播放器" @click="collapsed = true">
          <svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor" aria-hidden="true">
            <path d="M7.41 15.41 12 10.83l4.59 4.58L18 14l-6-6-6 6z" />
          </svg>
        </button>
      </div>

      <div
        ref="progressBar"
        class="mp-progress"
        role="slider"
        aria-label="播放进度"
        :aria-valuenow="Math.round(progress)"
        aria-valuemin="0"
        aria-valuemax="100"
        @click="seek"
      >
        <div class="mp-progress-inner" :style="{ width: `${progress}%` }"></div>
      </div>
      <div class="mp-time">
        <span>{{ formatTime(currentTime) }}</span>
        <span>{{ formatTime(duration) }}</span>
      </div>

      <div class="mp-controls">
        <button class="mp-icon-btn" type="button" :title="LOOP_MODES[loopMode].label" @click="cycleLoopMode">
          <span class="mp-loop-icon">{{ LOOP_MODES[loopMode].icon }}</span>
        </button>
        <button class="mp-icon-btn" type="button" aria-label="上一首" @click="prev">
          <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true">
            <path d="M6 6h2v12H6V6zm3.5 6 8.5 6V6l-8.5 6z" />
          </svg>
        </button>
        <button class="mp-play-btn" type="button" :aria-label="playing ? '暂停' : '播放'" @click="toggle">
          <svg v-if="!playing" viewBox="0 0 24 24" width="22" height="22" fill="currentColor" aria-hidden="true">
            <path d="M8 5v14l11-7z" />
          </svg>
          <svg v-else viewBox="0 0 24 24" width="22" height="22" fill="currentColor" aria-hidden="true">
            <path d="M6 4h4v16H6V4zm8 0h4v16h-4V4z" />
          </svg>
        </button>
        <button class="mp-icon-btn" type="button" aria-label="下一首" @click="next()">
          <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true">
            <path d="M6 18l8.5-6L6 6v12zM16 6v12h2V6h-2z" />
          </svg>
        </button>
        <button
          class="mp-icon-btn"
          type="button"
          :aria-label="showList ? '隐藏歌单' : '显示歌单'"
          @click="showList = !showList"
        >
          <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true">
            <path d="M3 13h2v-2H3v2zm0 4h2v-2H3v2zm0-8h2V7H3v2zm4 4h14v-2H7v2zm0 4h14v-2H7v2zM7 7v2h14V7H7z" />
          </svg>
        </button>
      </div>

      <div class="mp-volume">
        <svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor" aria-hidden="true">
          <path d="M3 9v6h4l5 5V4L7 9H3zm13.5 3a4.5 4.5 0 0 0-2.5-4.03v8.05A4.5 4.5 0 0 0 16.5 12z" />
        </svg>
        <input
          type="range"
          min="0"
          max="1"
          step="0.01"
          :value="volume"
          aria-label="音量"
          @input="onVolumeInput"
        />
      </div>

      <Transition name="mp-list">
        <ul v-if="showList" class="mp-list">
          <li
            v-for="(song, index) in playlist"
            :key="index"
            :class="{ active: index === currentIndex }"
            @click="playAt(index)"
          >
            <span class="mp-list-name">{{ song.name }}</span>
            <span class="mp-list-artist">{{ song.artist }}</span>
          </li>
        </ul>
      </Transition>
    </div>
  </div>
</template>

<style scoped>
.music-player {
  position: fixed;
  bottom: 1.5rem;
  left: 1.5rem;
  z-index: 1001;

  font-size: 14px;
  color: var(--vp-c-text);
}

/* ---------- 收起态 ---------- */

.mp-pill {
  display: flex;
  align-items: center;
  gap: 0.5rem;

  max-width: 12rem;
  height: 2.25rem;
  padding: 0 0.6rem;
  border: none;
  border-radius: 999px;

  color: var(--vp-c-accent-text, #fff);
  background: var(--vp-c-accent-bg);
  box-shadow: 0 2px 10px rgba(0, 0, 0, 0.18);

  cursor: pointer;

  transition: transform 0.2s ease;

  &:hover {
    transform: scale(1.04);
  }
}

.mp-pill-title {
  overflow: hidden;
  font-size: 0.8rem;
  white-space: nowrap;
  text-overflow: ellipsis;
}

.mp-pill-play {
  display: flex;
  flex-shrink: 0;
}

/* ---------- 唱片 ---------- */

.mp-disc {
  display: flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  overflow: hidden;

  width: 1.6rem;
  height: 1.6rem;
  border-radius: 50%;

  color: var(--vp-c-accent-text, #fff);
  background: radial-gradient(circle, var(--vp-c-accent-hover) 0 28%, #222 30% 100%);

  img {
    width: 100%;
    height: 100%;
    object-fit: cover;
  }

  &.spinning {
    animation: mp-rotate 6s linear infinite;
  }
}

@keyframes mp-rotate {
  to {
    transform: rotate(360deg);
  }
}

/* ---------- 展开态 ---------- */

.mp-card {
  width: 16rem;
  padding: 0.8rem 0.9rem;
  border: 1px solid var(--vp-c-border);
  border-radius: 10px;

  background: var(--vp-c-bg-elv);
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.15);
}

.mp-head {
  display: flex;
  align-items: center;
  gap: 0.6rem;
}

.mp-disc {
  width: 2.4rem;
  height: 2.4rem;
}

.mp-info {
  flex: 1;
  min-width: 0;

  p {
    overflow: hidden;
    margin: 0;
    white-space: nowrap;
    text-overflow: ellipsis;
  }
}

.mp-name {
  font-weight: 600;
}

.mp-artist {
  color: var(--vp-c-text-subtle);
  font-size: 0.75rem;
}

/* ---------- 进度条 ---------- */

.mp-progress {
  height: 4px;
  margin-top: 0.7rem;
  border-radius: 2px;

  background: var(--vp-c-border);
  cursor: pointer;
}

.mp-progress-inner {
  height: 100%;
  border-radius: 2px;
  background: var(--vp-c-accent-bg);
  transition: width 0.15s linear;
}

.mp-time {
  display: flex;
  justify-content: space-between;
  margin-top: 0.2rem;

  color: var(--vp-c-text-subtle);
  font-size: 0.7rem;
}

/* ---------- 控制按钮 ---------- */

.mp-controls {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-top: 0.5rem;
}

.mp-icon-btn {
  display: flex;
  align-items: center;
  justify-content: center;

  padding: 0.25rem;
  border: none;
  border-radius: 6px;

  color: var(--vp-c-text-mute);
  background: transparent;

  cursor: pointer;

  &:hover {
    color: var(--vp-c-accent);
    background: var(--vp-c-accent-soft);
  }
}

.mp-loop-icon {
  font-size: 0.85rem;
}

.mp-play-btn {
  display: flex;
  align-items: center;
  justify-content: center;

  width: 2.4rem;
  height: 2.4rem;
  padding: 0;
  border: none;
  border-radius: 50%;

  color: var(--vp-c-accent-text, #fff);
  background: var(--vp-c-accent-bg);

  cursor: pointer;

  transition: background 0.2s ease;

  &:hover {
    background: var(--vp-c-accent-hover);
  }
}

/* ---------- 音量 ---------- */

.mp-volume {
  display: flex;
  align-items: center;
  gap: 0.4rem;
  margin-top: 0.6rem;

  color: var(--vp-c-text-subtle);

  input[type='range'] {
    flex: 1;
    height: 4px;
    border-radius: 2px;
    accent-color: var(--vp-c-accent-bg);
    cursor: pointer;
  }
}

/* ---------- 歌单 ---------- */

.mp-list {
  overflow-y: auto;

  max-height: 10rem;
  margin: 0.6rem 0 0;
  padding: 0;

  list-style: none;

  border-top: 1px solid var(--vp-c-border);

  li {
    display: flex;
    gap: 0.5rem;
    justify-content: space-between;

    padding: 0.45rem 0.2rem;
    border-bottom: 1px solid var(--vp-c-border);

    cursor: pointer;

    &:last-child {
      border-bottom: none;
    }

    &.active,
    &:hover {
      .mp-list-name {
        color: var(--vp-c-accent);
      }
    }
  }
}

.mp-list-name {
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}

.mp-list-artist {
  flex-shrink: 0;
  color: var(--vp-c-text-subtle);
  font-size: 0.72rem;
}

.mp-list-enter-active,
.mp-list-leave-active {
  transition:
    opacity 0.15s ease,
    transform 0.15s ease;
}

.mp-list-enter-from,
.mp-list-leave-to {
  opacity: 0;
  transform: translateY(-4px);
}

/* ---------- 窄屏 ---------- */

@media (max-width: 719px) {
  .music-player {
    bottom: 1rem;
    left: 1rem;
  }
}
</style>

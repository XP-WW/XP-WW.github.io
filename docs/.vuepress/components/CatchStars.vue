<script setup>
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { award } from './cabin.js'
import SiteIcon from './SiteIcon.vue'

const emit = defineEmits(['close'])
const panel = ref(null)
const canvas = ref(null)
const state = ref('ready')
const score = ref(0)
const remaining = ref(20)
const best = ref(0)
const record = 'SUHE_STAR_SCORE'
const width = 360, height = 220, water = 187
let boat, elapsed, next, stars, sparks, previous, frame, ctx, keys = new Set()

function reset() {
  boat = width / 2
  elapsed = next = 0
  stars = []
  sparks = []
  score.value = 0
  remaining.value = 20
}

function paint() {
  ctx.clearRect(0, 0, width, height)
  function rect(x, y, w, h, color) {
    ctx.fillStyle = color
    ctx.fillRect(Math.round(x), Math.round(y), w, h)
  }
  rect(0, water + 8, width, height - water, '#132852')
  for (let i = 0; i < 36; i++) {
    rect((i * 51 + elapsed * (3 + i % 4)) % width, water + 9 + i * 13 % 23, 3 + i % 9, 1, '#77d4f68a')
  }
  for (const { x, y } of stars) {
    rect(x - 1, y - 9, 3, 19, '#ffda6b')
    rect(x - 7, y - 1, 15, 3, '#ffda6b')
    rect(x - 3, y - 3, 7, 7, '#ffeb84')
    rect(x - 1, y - 1, 3, 3, '#fffef7')
  }
  for (const p of sparks) rect(p.x, p.y, 2, 2, '#ffe698')
  const bob = Math.sin(elapsed * 4)
  rect(boat - 25, water + bob, 50, 3, '#fff2a8')
  rect(boat - 22, water + 3 + bob, 44, 3, '#edac63')
  rect(boat - 18, water + 6 + bob, 36, 3, '#aa5965')
  rect(boat - 15, water - 11 + bob, 2, 11, '#f5c078')
  rect(boat - 17, water - 10 + bob, 6, 6, '#fff7a0')
}

function update(dt) {
  elapsed += dt
  remaining.value = Math.max(0, Math.ceil(20 - elapsed))
  const direction = Number(keys.has('ArrowRight')) - Number(keys.has('ArrowLeft'))
  boat = Math.max(25, Math.min(335, boat + 240 * dt * direction))
  if (elapsed >= next) {
    stars.push({ x: next ? 25 + Math.random() * 310 : 180, y: -9, speed: 38 + elapsed * 3 })
    next += .9 - elapsed * .02
  }
  for (const star of stars) {
    star.speed += 57 * dt
    star.y += star.speed * dt
    if (star.y >= water) {
      if (Math.abs(star.x - boat) <= 27) {
        if (++score.value === 1) award('secret')
        for (let i = -3; i <= 3; i++) sparks.push({ x: star.x, y: water, vx: i * 20, vy: -100 + Math.abs(i) * 14 })
      }
    }
  }
  stars = stars.filter(star => star.y < water)
  for (const p of sparks) {
    p.x += dt * p.vx
    p.y += dt * p.vy
    p.vy += dt * 380
  }
  sparks = sparks.filter(p => p.y <= water)
}

function tick(now) {
  // 小时间步避免低帧率设备跳过接触点。标签页进入后台时暂停。
  let delta = Math.min(.25, (now - previous) / 1000)
  previous = now
  while (delta > 0 && remaining.value) {
    const step = Math.min(1 / 60, delta)
    update(step)
    delta -= step
  }
  paint()
  if (remaining.value) frame = requestAnimationFrame(tick)
  else {
    state.value = 'done'
    best.value = Math.max(best.value, score.value)
    try { localStorage.setItem(record, best.value) } catch { /* 本次仍显示分数 */ }
  }
}

function pause() {
  if (state.value !== 'playing') return
  cancelAnimationFrame(frame)
  keys.clear()
  state.value = 'paused'
}

function toggle() {
  if (state.value === 'playing') return pause()
  if (state.value !== 'paused') reset()
  previous = performance.now()
  state.value = 'playing'
  canvas.value.focus({ preventScroll: true })
  frame = requestAnimationFrame(tick)
}
function aim(event) {
  if (state.value !== 'playing' || !event.isPrimary) return
  const box = canvas.value.getBoundingClientRect()
  boat = Math.max(25, Math.min(335, (event.clientX - box.left) * width / box.width))
}
function keydown(event) {
  if (!['ArrowLeft', 'ArrowRight'].includes(event.key)) return
  event.preventDefault()
  keys.add(event.key)
}
function visibility() { if (document.hidden) pause() }
onMounted(() => {
  try { best.value = Number(localStorage.getItem(record)) || 0 } catch { /* 无存储时仍可玩 */ }
  ctx = canvas.value.getContext('2d')
  reset()
  paint()
  panel.value.showModal()
  document.addEventListener('visibilitychange', visibility)
  window.addEventListener('blur', pause)
})
onBeforeUnmount(() => {
  pause()
  document.removeEventListener('visibilitychange', visibility)
  window.removeEventListener('blur', pause)
})
</script>

<template>
  <dialog ref="panel" aria-labelledby="game-title" @close="emit('close')" @keydown="keydown"
    @keyup="keys.delete($event.key)" @keydown.space.self.prevent="toggle">
    <header>
      <h2 id="game-title">小船接星星</h2>
      <button type="button" aria-label="离开游戏" @click="panel.close()"><SiteIcon name="close" /></button>
    </header>
    <p>用左右方向键、鼠标或手指移动小船，看看 20 秒能接住多少颗星。</p>
    <div class="status">
      <strong>已接住 {{ score }} 颗</strong>
      <span>{{ remaining }} 秒</span>
    </div>
    <canvas ref="canvas" :width="width" :height="height" tabindex="0" aria-label="小船接星星，用左右方向键移动，空格暂停或继续"
      @pointermove="aim" @pointerdown="aim" @keydown.space.prevent.stop="!$event.repeat && toggle()" />
    <footer>
      <span role="status">{{ state === 'done' ? '本轮结束 · ' : '' }}最高 {{ best }} 颗</span>
      <button type="button" class="site-button primary" autofocus @click="toggle">
        {{ { ready:'开始游戏', playing:'暂停', paused:'继续', done:'再玩一次' }[state] }}
      </button>
    </footer>
  </dialog>
</template>

<style scoped lang="scss">
dialog {
  padding: clamp(14px, 3vw, 24px);
  background: #101d37;
  color: white;
  border-radius: 20px;
  border: 1px solid #ffffff30;
  width: min(610px, 96vw);
  max-width: none;
  max-height: 94dvh;
  overscroll-behavior: contain;
  &::backdrop { background: #050d20bd; }
}
header, footer, .status { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
header button { border: none; color: white; background: transparent; display: grid; width: 38px; height: 38px; place-items: center; }
p, footer span { color: #c0cfe9; font-size: .9rem; line-height: 1.7; }
.status { font-variant-numeric: tabular-nums; color: #ffe69c; }
canvas {
  display: block; margin: 14px auto; width: 100%; max-width: 79dvh; background: #091633 url('../assets/starry-sky.png') center / cover;
  border-radius: 10px; touch-action: none; image-rendering: pixelated;
  &:focus-visible { outline: 2px solid #ffda69; }
}
</style>

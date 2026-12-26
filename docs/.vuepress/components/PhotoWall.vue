<script setup>
import { computed, nextTick, ref } from 'vue'
import photos from '@temp/photos.js'
import SiteIcon from './SiteIcon.vue'
import PhotoPublisher from './PhotoPublisher.vue'

const viewer = ref(null)
const publisher = ref(null)
const strip = ref(null)
const index = ref(-1)
const current = computed(() => photos[index.value])
const multiple = photos.length > 1

function editCaption() {
  const item = current.value
  viewer.value.close()
  publisher.value.edit(item)
}

async function view(i) {
  index.value = (i + photos.length) % photos.length
  if (!viewer.value.open) viewer.value.showModal()
  await nextTick()
  strip.value?.children[index.value]?.scrollIntoView({ block: 'nearest', inline: 'center' })
}

let origin = null
function swipe(event) {
  if (!origin || !multiple) return
  const dx = event.changedTouches[0].clientX - origin.clientX
  const dy = event.changedTouches[0].clientY - origin.clientY
  if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy)) view(index.value + (dx < 0 ? 1 : -1))
  origin = null
}
</script>

<template>
  <PhotoPublisher ref="publisher" />
  <div class="wall">
    <header v-if="!photos.length" class="cover">
      <div class="intro">
        <span><SiteIcon name="camera" :size="19" /> 苏禾的相册</span>
        <h1>照片墙</h1>
        <p>第一张照片还在路上。</p>
      </div>
    </header>

    <template v-else>
      <header class="heading">
        <h1>照片墙</h1>
        <span><SiteIcon name="camera" /> {{ photos.length }} 张照片</span>
      </header>

      <div class="gallery">
        <button v-for="(photo, i) in photos" :key="photo.id" type="button" class="frame"
          :style="{ '--ratio': photo.width / photo.height }" :aria-label="'查看大图，' + photo.title"
          :aria-describedby="photo.description ? 'note-' + i : undefined" @click="view(i)">
          <img :src="photo.thumb" :width="photo.width" :height="photo.height" :alt="photo.title"
            :srcset="photo.width > photo.thumbWidth ? photo.thumb + ' ' + photo.thumbWidth + 'w, ' + photo.src + ' ' + photo.width + 'w' : undefined"
            :sizes="!multiple || photo.width / photo.height >= 2 ? '90vw' : '(max-width: 720px) 92vw, 40vw'"
            :loading="i < 3 ? 'eager' : 'lazy'" decoding="async" />
          <span class="caption" :class="{ described: photo.description }">
            <span class="copy">
              <strong>{{ photo.title }}</strong>
              <span v-if="photo.description" :id="'note-' + i">{{ photo.description }}</span>
            </span>
            <SiteIcon name="zoom" :size="19" />
          </span>
        </button>
      </div>

      <dialog ref="viewer" class="viewer" aria-label="查看照片" @close="index = -1"
        @keydown.left.prevent="view(index - 1)" @keydown.right.prevent="view(index + 1)">
        <div class="bar">
          <span v-if="current" class="counter">{{ index + 1 }} / {{ photos.length }}</span>
          <button class="dismiss" type="button" aria-label="关闭大图" autofocus @click="viewer.close()">
            <SiteIcon name="close" :size="24" />
          </button>
        </div>
        <template v-if="current">
          <div class="stage" @click.self="viewer.close()" @touchstart.passive="origin = $event.touches.length === 1 ? $event.touches[0] : null"
            @touchend.passive="swipe" @touchcancel="origin = null">
            <img :key="current.id" :src="current.src" :alt="current.title" />
            <template v-if="multiple">
              <button class="previous" type="button" aria-label="上一张" @click="view(index - 1)"><SiteIcon name="chevron" :size="23" /></button>
              <button class="next" type="button" aria-label="下一张" @click="view(index + 1)"><SiteIcon name="chevron" :size="23" /></button>
            </template>
          </div>
          <div class="details">
            <div aria-live="polite" aria-atomic="true">
              <strong>{{ current.title }}</strong>
              <p v-if="current.description" :key="current.id">{{ current.description }}</p>
            </div>
            <button v-if="publisher?.ready" type="button" class="edit" @click="editCaption">
              {{ current.description ? '编辑描述' : '添加描述' }}
            </button>
            <div v-if="multiple" ref="strip" class="strip">
              <button v-for="(photo, i) in photos" :key="photo.id" type="button"
                :aria-label="'跳转到' + photo.title" :aria-current="index === i ? 'true' : undefined" @click="view(i)">
                <img :src="photo.thumb" alt="" loading="lazy" />
              </button>
            </div>
          </div>
        </template>
      </dialog>
    </template>
  </div>
</template>

<style scoped lang="scss">
.wall {
  button { border: none; background: none; color: inherit; font: inherit; padding: 0; cursor: pointer; }
  button:focus-visible { outline: 3px solid var(--vp-c-accent); outline-offset: 3px; }
}

.cover {
  --paper: #e1f4ff;
  --scene: url('/album.webp');
  --ink: #112544;
  --muted: #345578;
  position: relative;
  isolation: isolate;
  display: flex;
  align-items: center;
  overflow: hidden;
  border-radius: 24px;
  min-height: clamp(365px, 32vw, 512px);
  background: var(--paper);
  color: var(--ink);
  &::before {
    content: '';
    position: absolute;
    z-index: -1;
    inset: 0;
    background: linear-gradient(90deg, var(--paper), transparent 48%), var(--scene) right center / cover no-repeat;
  }
}

[data-theme='dark'] .cover {
  --paper: #050f30;
  --scene: url('/album-night.webp');
  --ink: #f6f9ff;
  --muted: #c5d6f3;
}

.intro {
  padding: 6%;
  span {
    display: flex;
    align-items: center;
    gap: 9px;
    font-size: .95rem;
    letter-spacing: .1em;
    color: var(--muted);
    font-weight: 550;
  }
  h1 { margin-top: 15px; font-size: clamp(3rem, 4.8vw, 4.7rem); line-height: 1.25; letter-spacing: .02em; color: inherit; }
  p { color: var(--muted); margin: 14px 0 0; line-height: 1.7; font-size: clamp(1rem, 1.25vw, 1.2rem); }
}

.heading {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin: 8px 0 28px;
  h1 { font-size: clamp(1.85rem, 3vw, 2.4rem); }
  span { display: inline-flex; align-items: center; gap: 9px; color: var(--vp-c-text-subtle); font-size: .95rem; }
}

// 用原片宽高比作为伸展权重，同一行等高且不裁切。
.gallery {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-start;
  gap: clamp(12px, 1.3vw, 20px);
  --row: clamp(185px, 17vw, 265px);
}

.frame {
  position: relative;
  overflow: hidden;
  border-radius: 15px;
  flex: var(--ratio) 1 calc(var(--row) * var(--ratio));
  max-width: min(100%, 430px * var(--ratio));
  min-width: 0;
  background: var(--vp-c-bg-soft);
  box-shadow: 0 3px 14px rgb(20 44 82 / 6%);
  img { display: block; width: 100%; height: auto; transition: transform .4s ease; }
  &:only-child { margin: auto; max-width: min(100%, 76vh * var(--ratio)); }
  &:hover img, &:focus-visible img { transform: scale(1.035); }
}

.caption {
  position: absolute;
  inset: auto 0 0;
  display: flex;
  align-items: center;
  gap: 12px;
  justify-content: space-between;
  padding: 46px 18px 16px;
  background: linear-gradient(transparent, rgb(7 14 28 / 75%));
  color: white;
  .copy { display: grid; min-width: 0; gap: 4px; text-align: left; }
  strong { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-weight: 600; }
  &.described { background: linear-gradient(transparent, rgb(5 12 26 / 56%) 50%, rgb(5 12 26 / 84%)); }
  .copy span {
    display: -webkit-box;
    -webkit-box-orient: vertical;
    -webkit-line-clamp: 2;
    overflow: hidden;
    overflow-wrap: anywhere;
    color: #f1f5fc;
    font-size: .9em;
    line-height: 1.5;
  }
}
@media (hover: hover) {
  .caption:not(.described) { opacity: 0; transition: opacity .22s ease; }
  .frame:hover .caption, .frame:focus-visible .caption { opacity: 1; }
}

.viewer {
  position: fixed;
  inset: 0;
  margin: 0;
  padding: 0;
  width: 100%;
  height: 100dvh;
  max-width: none;
  max-height: none;
  border: none;
  background: transparent;
  color: white;
  &[open] { display: grid; grid-template-rows: auto minmax(0, 1fr) auto; }
  &::backdrop { background: rgb(5 10 19 / 96%); }
  .bar, .stage { position: relative; display: grid; place-items: center; }
  .bar { height: 64px; }
  .counter { letter-spacing: .1em; color: #d4dce9; font-size: .88rem; font-variant-numeric: tabular-nums; }
  .bar button, .stage button {
    position: absolute;
    background: #192333b5;
    border: 1px solid #ffffff26;
    display: grid;
    place-items: center;
    width: 44px;
    height: 44px;
    border-radius: 50%;
    &:hover { background: #41506a; }
  }
  .dismiss, .next { right: 2vw; }
  .previous { left: 2vw; transform: rotate(180deg); }
  .stage {
    grid-template: minmax(0, 1fr) / minmax(0, 1fr);
    img { max-width: 90%; max-height: 100%; border-radius: 7px; object-fit: contain; }
  }
  .details {
    min-width: 0;
    text-align: center;
    padding: 18px 0 max(20px, env(safe-area-inset-bottom));
    strong { display: block; padding: 0 14px; font-weight: 500; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    p {
      margin: 6px auto 0;
      width: min(90%, 46rem);
      font-size: .93rem;
      color: #d4dce9;
      line-height: 1.6;
      overflow-wrap: anywhere;
      max-height: 22dvh;
      overflow: auto;
    }
    .edit { color: #adcbff; font-size: .88rem; padding: 8px 14px; }
    .edit:hover { text-decoration: underline; }
  }
}

.strip {
  display: flex;
  width: fit-content;
  max-width: 96%;
  gap: 9px;
  margin: 12px auto 0;
  overflow-x: auto;
  scrollbar-width: none;
  padding: 6px;
  button {
    flex: none;
    opacity: .55;
    border-radius: 6px;
    transition: opacity .2s;
    &:hover { opacity: 1; }
    &[aria-current] { opacity: 1; outline: 2px solid white; outline-offset: 2px; }
  }
  img { display: block; object-fit: cover; width: 62px; height: 46px; border-radius: inherit; }
}
:global(body:has(.viewer[open])) { overflow: hidden; }

@media (max-width: 1020px) {
  .cover::before {
    background: linear-gradient(90deg, var(--paper) 7%, transparent 65%), var(--scene) 92% center / cover no-repeat;
  }
}
@media (max-width: 719px) {
  .cover {
    display: block;
    border-radius: 19px;
    min-height: 0;
    --scene-height: clamp(245px, 70vw, 340px);
    padding-bottom: var(--scene-height);
    &::before {
      inset: auto 0 0;
      height: calc(var(--scene-height) + 12px);
      background: linear-gradient(var(--paper), transparent 24%), var(--scene) 96% center / cover no-repeat;
    }
  }
  .intro {
    padding: 32px 24px 0;
    span { font-size: .83rem; }
    h1 { font-size: 2.5rem; margin-top: 10px; }
    p { font-size: .95rem; margin-top: 8px; }
  }
  .heading { margin: 4px 0 20px; span { font-size: .86rem; } }
  .gallery { --row: 37vw; gap: 10px; }
  .frame { border-radius: 11px; max-width: 100%; }
  .caption { font-size: .86rem; padding: 28px 12px 10px; gap: 6px; svg { display: none; } }
  .viewer .stage img { max-width: 100%; border-radius: 0; }
  .viewer .stage button { width: 36px; height: 36px; }
  .strip img { width: 46px; height: 38px; }
}
@media (max-height: 480px) {
  .viewer .bar { height: 48px; }
  .viewer .details { padding: 10px 0; }
  .strip { display: none; }
}
</style>

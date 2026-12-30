<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, ref, shallowRef, watch } from 'vue'
import { RouteLink, useRoute, useRouter, withoutScrollRestoration } from 'vuepress/client'
import SiteIcon from './SiteIcon.vue'
import { places } from '../data/places.js'
import photos from '@temp/photos.js'
import RegionMap from './RegionMap.vue'
import CityPostcard from './CityPostcard.vue'
import { award } from './cabin.js'
import { distanceKm } from './placeMap.js'

const focusPlaces = shallowRef(places)
const route = useRoute()
const router = useRouter()
const regions = [...new Set(places.map(place => place.region))].map(region => ({
  name: region, items: places.filter(place => place.region === region),
}))
const region = ref('')
const filtered = computed(() => regions.find(item => item.name === region.value)?.items ?? places)
const current = ref(places[0])
const album = computed(() => photos.filter(photo => photo.place === current.value.name))
const postcard = ref(null)
const districts = shallowRef(null)
const district = computed(() => districts.value?.[current.value.name])
const outlineBox = computed(() => {
  const [left, top, right, bottom] = district.value.bounds
  return [left, top, right - left, bottom - top].join(' ')
})
const home = places.find(place => place.label === '常驻地') ?? places[0]
const farthest = places.reduce((a, b) => distanceKm(home, a) > distanceKm(home, b) ? a : b, home)
const distance = computed(() => {
  if (current.value.name === home.name) {
    return '最远的足迹在' + farthest.name + '，直线约 ' + Math.round(distanceKm(home, farthest)) + ' 公里'
  }
  return '距' + home.name + '直线约 ' + Math.round(distanceKm(home, current.value)) + ' 公里'
})
const amapUrl = computed(() => {
  const { fullName, lon, lat } = current.value
  return `https://uri.amap.com/marker?position=${lon},${lat}&coordinate=wgs84&name=${encodeURIComponent(fullName)}`
})
const shareButton = ref(null)
const copied = ref(false)
const manualLink = ref('')
const linkField = ref(null)
const missing = ref(false)
let copyTimer
watch(current, () => {
  clearTimeout(copyTimer)
  copied.value = false
  manualLink.value = ''
})

async function copyPlace() {
  const place = current.value
  const url = new URL(location.pathname, location.origin)
  url.searchParams.set('place', place.name)
  clearTimeout(copyTimer)
  try {
    await navigator.clipboard.writeText(url.href)
    if (!shareButton.value || current.value !== place) return
    manualLink.value = ''
    copied.value = true
    copyTimer = setTimeout(() => { copied.value = false }, 2000)
  } catch {
    if (!shareButton.value || current.value !== place) return
    copied.value = false
    manualLink.value = url.href
    await nextTick()
    linkField.value?.focus({ preventScroll: true })
    linkField.value?.select()
  }
}

onMounted(() => {
  watch(() => route.query.place, name => {
    const target = places.find(p => p.name === name || p.fullName === name)
    missing.value = name !== undefined && !target
    if (target) {
      award('explore')
      if (target.name !== current.value.name || focusPlaces.value === places) center(target)
    } else {
      current.value = places[0]
      showAll()
    }
  }, { immediate: true })
})
onBeforeUnmount(() => clearTimeout(copyTimer))

function center(place) {
  if (region.value && region.value !== place.region) region.value = ''
  current.value = place
  focusPlaces.value = [place]
}

function shareSelection(place) {
  if (route.query.place === place.name) return
  router.replace(withoutScrollRestoration({
    path: route.path, query: { ...route.query, place: place.name }, hash: route.hash,
  }))
}

function focus(place) {
  center(place)
  shareSelection(place)
}

function showAll() {
  region.value = ''
  focusPlaces.value = [...places]
}

function filterRegion(name) {
  region.value = name
  if (name && current.value.region !== name) {
    current.value = filtered.value[0]
    shareSelection(current.value)
  }
  focusPlaces.value = [...filtered.value]
}

function step(direction) {
  const list = filtered.value
  const index = list.findIndex(place => place.name === current.value.name)
  focus(list[(index + direction + list.length) % list.length])
}
</script>

<template>
  <section v-if="places.length" aria-labelledby="travel-title">
    <div class="section-head">
      <h2 class="section-title" id="travel-title"><SiteIcon name="pin" :size="25" />旅行地图</h2>
      <span class="count">{{ regions.length }} 省市 · {{ places.length }} 处足迹</span>
    </div>
    <div class="atlas panel">
      <RegionMap :current="current.name" :focus-places="focusPlaces" @select="focus" @overview="showAll"
        @loaded="districts = $event" @postcard="postcard.open()" />
      <div class="journal">
        <div class="region">
          {{ current.region === current.name ? '直辖市' : current.region }}<span>{{ current.label }}</span>
          <button ref="shareButton" type="button" class="share" @click="copyPlace" :title="'复制' + current.name + '的分享链接'">
            <SiteIcon :name="copied ? 'check' : 'copy'" :size="16" />
            <span aria-live="polite">{{ copied ? '已复制' : '分享地点' }}</span>
          </button>
        </div>
        <label v-if="manualLink" class="manual-link">
          请手动复制地点链接
          <input ref="linkField" :value="manualLink" readonly @click="$event.target.select()" />
        </label>
        <div aria-live="polite">
          <h3>{{ current.name }}</h3>
          <div class="coords">{{ Math.abs(current.lat) }}°{{ current.lat < 0 ? 'S' : 'N' }} · {{ Math.abs(current.lon) }}°{{ current.lon < 0 ? 'W' : 'E' }}</div>
          <div v-if="places.length > 1" class="distance">{{ distance }}</div>
          <div v-if="current.visitedAt" class="distance">首次到访 · <time :datetime="current.visitedAt">{{ current.visitedAt }}</time></div>
          <p v-if="current.story" class="story">{{ current.story }}</p>
          <div v-if="missing" class="notice">未找到分享的地点，已显示默认位置。</div>
        </div>
        <div v-if="album.length" class="distance">{{ current.name }}相册 · {{ album.length }} 张</div>
        <div v-if="album.length" :key="current.name" class="album" role="group" :aria-label="current.name + '的照片'">
          <RouteLink v-for="photo in album" :key="photo.id" :to="'/photos.html?photo=' + encodeURIComponent(photo.id)"
            :title="photo.description || photo.title" :aria-label="'查看' + current.name + '的照片「' + photo.title + '」'">
            <img :src="photo.thumb" :alt="photo.title" width="92" height="68" loading="lazy" />
          </RouteLink>
        </div>
        <button class="postcard" type="button" aria-haspopup="dialog" @click="postcard.open()">
          <span class="stamp" aria-hidden="true">
            <svg v-if="district" width="32" height="26" :viewBox="outlineBox">
              <path :d="district.d" fill="currentColor" fill-rule="evenodd" />
            </svg>
            <SiteIcon v-else name="pin" />
          </span>
          <span>{{ current.name }}明信片<small>写一句话，保存为图片</small></span>
          <SiteIcon name="chevron" :size="17" />
        </button>
        <div class="city-links">
          <a class="text-link" :href="amapUrl" target="_blank" rel="noopener noreferrer"
            :aria-label="'在高德地图查看' + current.name">
            高德地图 <SiteIcon name="external" :size="17" />
          </a>
          <RouteLink v-if="current.link" :to="current.link" class="text-link">
            {{ current.linkText || '阅读游记' }} <SiteIcon name="arrow" :size="16" />
          </RouteLink>
          <select :value="region" aria-label="按省市筛选地点" @change="filterRegion($event.target.value)">
            <option value="">全部 · {{ places.length }}</option>
            <option v-for="group in regions" :key="group.name" :value="group.name">{{ group.name }} · {{ group.items.length }}</option>
          </select>
        </div>
        <div class="cities" role="group" aria-label="选择地点">
          <button v-for="place in filtered" :key="place.name" type="button" :title="place.fullName"
            :aria-pressed="current.name === place.name" @click="focus(place)">{{ place.name }}</button>
        </div>
        <div class="picker">
          <button type="button" aria-label="上一处" @click="step(-1)"><SiteIcon name="back" :size="18" /></button>
          <select :value="current.name" aria-label="选择地点" @change="focus(places.find(p => p.name === $event.target.value))">
            <optgroup v-for="region in regions" :key="region.name" :label="region.name">
              <option v-for="place in region.items" :key="place.name" :value="place.name">{{ place.fullName }}</option>
            </optgroup>
          </select>
          <button type="button" aria-label="下一处" @click="step(1)"><SiteIcon name="arrow" :size="18" /></button>
        </div>
      </div>
    </div>
    <CityPostcard ref="postcard" :place="current" :district="district" />
    <div class="legend">
      <span><i></i>已到访 <i class="lit"></i>当前选中<span class="tip">点击区域查看，拖动可平移</span></span>
      <span>
        <a href="/maps/regions.json" download>区域数据</a>
        <a href="https://opendatacommons.org/licenses/odbl/1-0/" target="_blank" rel="noopener noreferrer">ODbL 1.0</a> ·
        <a href="https://www.geonames.org/" target="_blank" rel="noopener noreferrer">GeoNames</a>
        <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener noreferrer"> CC BY 4.0</a>
      </span>
    </div>
  </section>
</template>

<style scoped lang="scss">
.count { color: var(--vp-c-text-subtle); font-size: .9rem; }
.atlas.panel {
  display: grid;
  overflow: hidden;
  grid-template-columns: minmax(0, 1fr) clamp(332px, 30%, 424px);
  color: #f2fbff;
  background: linear-gradient(155deg, #132e42, #091e30 85%);
}
.journal {
  min-width: 0;
  padding: clamp(18px, 2vw, 32px);
  align-self: center;
  button {
    color: inherit;
    cursor: pointer;
    background: #b6e9ff0a;
    border: 1px solid #bfdaff38;
    border-radius: 9px;
    min-height: 40px;
    font-size: .87rem;
    &:hover { background: #59d9d62e; border-color: #61e9e8; }
    &[aria-pressed='true'] { color: #052b35; font-weight: 650; background: #83f8ed; border-color: #b5fffc; }
  }
  :focus-visible { outline: 3px solid #ffcf77; outline-offset: 2px; }
  .region { display: flex; gap: 12px; align-items: center; color: #bddeff; font-weight: 500; }
  .region > span { color: #9df1db; background: #32cdad24; font-size: .78rem; padding: 4px 9px; border-radius: 6px; }
  .region .share {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 7px;
    margin-left: auto;
    width: 102px;
    padding: 0;
    border-radius: 22px;
  }
  .notice, .manual-link { display: block; margin-top: 8px; color: #ffe39d; font-size: .85rem; }
  .manual-link input, select {
    color: #f1f7ff;
    background: #112d40;
    border: 1px solid #95caff66;
    padding: 0 8px;
    min-height: 40px;
    border-radius: 9px;
    font-size: 1rem;
  }
  .manual-link input { display: block; width: 100%; margin-top: 6px; }
  h3 { margin: 6px 0 10px; font-size: clamp(2rem, 3vw, 3rem); line-height: 1.25; color: inherit; }
  .coords { font: .86rem ui-monospace, monospace; letter-spacing: .045em; color: #a2c7d2; }
  .distance { font-size: .9rem; color: #e2edff; margin-top: 12px; }
  .story { font-size: .92rem; line-height: 1.75; margin: 12px 0 0; white-space: pre-line; overflow-wrap: anywhere; }
  .album {
    display: flex;
    gap: 8px;
    overflow-x: auto;
    margin: 8px -4px 0;
    padding: 4px;
    a { flex: none; border-radius: 8px; }
    img { display: block; width: 92px; height: 68px; object-fit: cover; border-radius: inherit; }
    a:hover { outline: 2px solid #83f8ed; }
  }
  button.postcard {
    display: flex;
    width: 100%;
    margin-top: 14px;
    gap: 14px;
    padding: 10px 12px;
    align-items: center;
    text-align: left;
    font-size: .96rem;
    font-weight: 600;
    background: linear-gradient(110deg, #64f2d91f, #44c0e808);
    border-color: #71e3d64a;
    .stamp {
      display: grid;
      place-items: center;
      background: #9af1e1;
      color: #13505d;
      width: 52px;
      height: 40px;
      border: 2px dashed #163844;
      border-radius: 3px;
      transform: rotate(-7deg);
    }
    small { display: block; color: #b1d9e5; margin-top: 2px; font-size: .78rem; font-weight: 400; }
    > svg { margin-left: auto; color: #9af1e1; }
  }
  .city-links { display: flex; flex-wrap: wrap; align-items: center; gap: 0 8px; margin-top: 10px; }
  .city-links select { margin-left: auto; max-width: 114px; font-size: .84rem; cursor: pointer; }
  .text-link { min-height: 40px; color: #8df2ee; &:hover { color: #fff; } }
  .cities {
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: 7px;
    margin-top: 18px;
    max-height: 340px;
    overflow-y: auto;
    padding: 4px;
    margin-inline: -4px;
  }
  .cities button { padding: 0 2px; }
  .picker { display: none; }
}

.legend, .legend > span { display: flex; align-items: center; flex-wrap: wrap; }
.legend {
  margin-top: 10px;
  justify-content: space-between;
  color: var(--vp-c-text-subtle);
  gap: 6px;
  font-size: .78rem;
  span { gap: 5px; }
  .tip { margin-left: 10px; }
  i { width: 12px; height: 12px; border-radius: 3px; background: #0798ad; }
  i.lit { background: #72eee5; margin-left: 8px; border: 1px solid #19878b; }
  a { color: inherit; &:hover { text-decoration: underline; } }
}

@media (max-width: 780px) {
  .atlas.panel { grid-template-columns: minmax(0, 1fr); }
  .journal {
    padding: 16px;
    .cities, .city-links select { display: none; }
    .distance { font-size: .86rem; margin-top: 6px; }
    .city-links { margin-top: 3px; gap: 18px; }
    .picker {
      display: flex;
      gap: 8px;
      margin-top: 6px;
      button { display: grid; place-items: center; width: 44px; min-height: 44px; padding: 0; flex: none; }
      select { flex: 1; min-width: 0; border-color: #769da9; }
    }
    h3 { margin-top: 0; margin-bottom: 6px; }
  }
  .legend { font-size: .72rem; }
}
</style>

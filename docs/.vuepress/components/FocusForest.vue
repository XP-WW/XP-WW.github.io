<script setup>
import { computed, ref, watch, watchEffect } from 'vue'
import { useDarkMode } from 'vuepress-theme-hope/client'
import { groveOf, slots, species, stages } from './focusForest.js'
import { height, paintForest, width } from './forestScene.js'
import SiteIcon from './SiteIcon.vue'

const props = defineProps({ trees: { type: Array, required: true } })
const { isDarkMode } = useDarkMode()
const scene = ref(null)
const chosen = ref('')
const pages = computed(() => Math.ceil(props.trees.length / slots.length))
const page = ref(pages.value)
const grove = computed(() => groveOf(props.trees, page.value))
const selected = computed(() => grove.value.find(tree => tree.id === chosen.value) ?? grove.value.at(-1))
const minutes = computed(() => props.trees.reduce((sum, tree) => sum + tree.minutes, 0))

function go(n) {
  page.value = n
  chosen.value = ''
}

watch(() => props.trees.length, () => go(pages.value))
watchEffect(() => {
  if (scene.value) paintForest(scene.value, grove.value, isDarkMode.value)
})

function describe(tree) {
  return '第 ' + tree.number + ' 棵 · ' + species[tree.kind] + ' · ' + stages[tree.stage]
}
</script>

<template>
  <div class="forest">
    <div class="summary">
      <div><strong>{{ trees.length }}</strong> 棵树<span>累计专注 {{ minutes }} 分钟</span></div>
      <div v-if="pages > 1" class="paging">
        <button type="button" aria-label="上一片林地" :disabled="page <= 1" @click="go(page - 1)">
          <SiteIcon name="back" :size="18" />
        </button>
        <span aria-live="polite">{{ page }} / {{ pages }}</span>
        <button type="button" aria-label="下一片林地" :disabled="page >= pages" @click="go(page + 1)">
          <SiteIcon name="arrow" :size="18" />
        </button>
      </div>
    </div>
    <div class="landscape" role="group" aria-label="湖畔林地，选择一棵树查看专注记录">
      <canvas ref="scene" :width="width" :height="height" aria-hidden="true" />
      <button v-for="tree in grove" :key="tree.id" type="button" class="tree"
        :aria-label="describe(tree) + '，' + tree.date + '，专注 ' + tree.minutes + ' 分钟'"
        :aria-pressed="selected === tree" :title="describe(tree)"
        :style="{ left: tree.x / width * 100 + '%', top: tree.y / height * 100 + '%' }"
        @click="chosen = tree.id" />
    </div>
    <div v-if="selected" class="details" role="status">
      <strong>{{ describe(selected) }}</strong>
      <div>
        <time :datetime="selected.date">{{ selected.date }} {{ selected.time }}</time>
        <span>专注 {{ selected.minutes }} 分钟</span>
      </div>
      <p v-if="selected.untilNext">再完成 {{ selected.untilNext }} 轮专注，就能长成{{ stages[selected.stage + 1] }}。</p>
      <p v-else>这棵树长大了。点选其他树，看看是哪轮专注种下的。</p>
    </div>
    <div v-else class="details">
      <strong>这里是你的第一片林地</strong>
      <p>完成一轮专注，就能种下一棵树。继续专注，树苗会长成小树，再长成大树。</p>
    </div>
  </div>
</template>

<style scoped lang="scss">
.summary, .paging, button { display: flex; align-items: center; }
.summary {
  justify-content: space-between;
  gap: 8px;
  flex-wrap: wrap;
  margin: 10px 0;
  font-size: .9rem;
  strong { color: var(--vp-c-accent); font-size: 1.45rem; }
  span { color: var(--vp-c-text-mute); }
  > div:first-child span { margin-left: 12px; }
}
button {
  background: none;
  border: none;
  padding: 0;
  color: inherit;
  cursor: pointer;
  justify-content: center;
  &:disabled { cursor: default; opacity: .3; }
  &:focus-visible { outline: 2px solid var(--vp-c-accent); outline-offset: -2px; }
}
.paging {
  gap: 4px;
  font-size: .82rem;
  button {
    width: 36px;
    height: 36px;
    border-radius: 50%;
    &:enabled:hover { background: var(--vp-c-bg-soft); }
  }
}
.landscape {
  position: relative;
  border-radius: 14px;
  overflow: hidden;
  canvas { width: 100%; height: auto; display: block; image-rendering: pixelated; }
}
.tree {
  position: absolute;
  width: 17%;
  height: 25%;
  transform: translate(-50%, -90%);
  border-radius: 15%;
  &:focus-visible { outline-color: white; }
  &:hover, &[aria-pressed=true] {
    &::after {
      content: '';
      position: absolute;
      top: 93%;
      width: 58%;
      height: 6%;
      background: #ffeb86;
      box-shadow: 0 2px #a2502c;
    }
  }
  &[aria-pressed=true]::before {
    content: '';
    position: absolute;
    bottom: 102%;
    width: 28%;
    aspect-ratio: 1.5;
    background: #ffeb86;
    clip-path: polygon(0 0, 100% 0, 100% 33%, 83% 33%, 83% 66%, 66% 66%, 66% 100%, 34% 100%, 34% 66%, 17% 66%, 17% 33%, 0 33%);
  }
}
.details {
  margin-top: 14px;
  font-size: .94rem;
  div, p { font-size: .86rem; color: var(--vp-c-text-mute); margin: 5px 0; line-height: 1.55; }
  div { display: flex; flex-wrap: wrap; gap: 0 14px; }
}
@media (max-width: 389px) {
  .summary > div:first-child span { display: block; margin-left: 0; font-size: .8rem; }
}
</style>

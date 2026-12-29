<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import { RouteLink } from 'vuepress/client'
import SiteIcon from './SiteIcon.vue'
import { getPosition } from './readingPosition.js'

const props = defineProps({ article: { type: Object, required: true }, detailed: Boolean })
const info = computed(() => props.article.info)
const minutes = computed(() => Math.max(1, Math.round(info.value.readingTime?.minutes || 1)))
const progress = ref(0)
onMounted(() => watch(() => props.article.path, path => {
  progress.value = Math.round(getPosition(path) * 100)
}, { immediate: true }))
</script>

<template>
  <RouteLink class="post" :class="{ detailed }" :to="article.path">
    <div v-if="info.cover" class="illustration">
      <img :src="info.cover" alt="" loading="lazy" />
    </div>
    <div class="copy">
      <strong>{{ info.title }}</strong>
      <p v-if="detailed && info.summary">{{ info.summary }}</p>
      <div class="meta">
        <span v-if="info.interactive" class="interactive"><SiteIcon name="code" :size="16" />可运行</span>
        <span v-if="progress" class="position">上次读到 {{ progress }}%</span>
        <span v-else-if="info.readingTime">{{ minutes }} 分钟阅读</span>
        <time v-if="detailed && info.date">{{ new Date(info.date).toISOString().slice(0, 10) }}</time>
      </div>
    </div>
    <SiteIcon class="arrow" name="arrow" :size="18" />
    <i v-if="progress" class="progress" :style="{ width: progress + '%' }" aria-hidden="true" />
  </RouteLink>
</template>

<style scoped lang="scss">
a.post {
  position: relative;
  display: flex;
  align-items: center;
  gap: clamp(14px, 1.5vw, 24px);
  min-width: 0;
  padding: 12px 20px 12px 12px;
  background: var(--vp-c-bg-elv);
  color: var(--vp-c-text);
  border: 1px solid var(--vp-c-border);
  border-radius: 16px;
  box-shadow: var(--panel-shadow);
  text-decoration: none;
  overflow: hidden;
  line-height: 1.5;
  transition: border-color .2s;
  &:hover, &:focus-visible {
    border-color: var(--vp-c-accent);
    .arrow, strong { color: var(--vp-c-accent); }
  }
}
.illustration {
  flex: none;
  align-self: stretch;
  width: clamp(116px, 12vw, 190px);
  min-height: clamp(88px, 7vw, 110px);
  position: relative;
  overflow: hidden;
  border-radius: 10px;
  background: #192960;
  img {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    object-fit: cover;
    object-position: 57% center;
  }
}
.copy { min-width: 0; }
strong { font-size: clamp(1rem, 1.28vw, 1.18rem); font-weight: 650; overflow-wrap: anywhere; }
.meta, .interactive { display: flex; align-items: center; }
.meta {
  margin-top: 10px;
  flex-wrap: wrap;
  gap: 6px 12px;
  font-size: .82rem;
  color: var(--vp-c-text-subtle);
}
.interactive {
  gap: 4px;
  background: var(--vp-c-accent-soft);
  color: var(--vp-c-accent);
  padding: 3px 8px;
  border-radius: 6px;
  font-weight: 600;
}
.arrow { margin-left: auto; flex: none; color: var(--vp-c-text-subtle); }
.position { color: var(--vp-c-accent); }
.progress { position: absolute; bottom: 0; left: 0; height: 3px; background: var(--vp-c-accent-bg); }

a.post.detailed {
  flex-direction: column;
  align-items: stretch;
  padding: 0;
  height: 100%;
  gap: 0;
  .illustration {
    width: 100%;
    aspect-ratio: 2.65;
    border-radius: 0;
  }
  .copy { flex: 1; display: flex; flex-direction: column; padding: clamp(16px, 2vw, 26px); }
  .copy:first-child { padding-right: 62px; }
  strong { font-size: clamp(1.1rem, 1.6vw, 1.4rem); }
  p { font-size: .94rem; color: var(--vp-c-text-mute); line-height: 1.8; margin: 10px 0 20px; }
  .meta { margin-top: auto; }
  time { margin-left: auto; }
  .arrow { display: none; }
}

@media (prefers-reduced-motion: no-preference) {
  img { transition: transform .35s; }
  .post:hover img { transform: scale(1.07); }
}
@media (max-width: 1100px) {
  .arrow { display: none; }
  a.post { padding: 10px; }
}
@media (max-width: 540px) {
  a.post { gap: 12px; }
  .illustration { width: 29%; min-height: 78px; }
  strong { font-size: .95rem; }
  .meta { font-size: .76rem; gap: 6px; margin-top: 7px; }
  .interactive { padding: 2px 5px; }
}
</style>

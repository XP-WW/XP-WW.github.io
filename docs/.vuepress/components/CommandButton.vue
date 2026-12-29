<script setup>
import { onMounted, ref } from 'vue'
import SiteIcon from './SiteIcon.vue'

const modifier = ref('Ctrl')
onMounted(() => {
  if (/Mac|iPhone|iPad/.test(navigator.platform)) modifier.value = '⌘'
})

function open() {
  window.dispatchEvent(new Event('suhe:commands'))
}
</script>

<template>
  <button type="button" class="vp-search-button" aria-label="搜索与快捷指令" aria-haspopup="dialog"
    aria-keyshortcuts="Control+k Meta+k" :title="`搜索与快捷指令 (${modifier} K)`" @click="open">
    <SiteIcon name="search" class="search-icon" />
    <span class="vp-search-placeholder">搜索</span>
    <span class="vp-search-key-hints" aria-hidden="true">
      <kbd class="vp-search-key">{{ modifier }}</kbd><kbd class="vp-search-key">K</kbd>
    </span>
  </button>
</template>

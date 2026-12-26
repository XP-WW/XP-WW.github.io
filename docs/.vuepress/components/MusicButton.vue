<script setup>
import playlist from '../music/playlist.js'
</script>

<template>
  <button v-if="playlist.length" class="music-toggle" type="button" popovertarget="music-panel" aria-label="音乐播放器" title="音乐播放器">
    <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true">
      <path d="M9 17.5V5l12-2v12.5" />
      <ellipse cx="6" cy="18" rx="3" ry="2.7" />
      <ellipse cx="18" cy="16" rx="3" ry="2.7" />
    </svg>
  </button>
</template>

<style scoped>
.music-toggle {
  display: grid;
  place-items: center;
  padding: 6px;
  border: 0;
  background: transparent;
  color: var(--vp-c-text);
  cursor: pointer;
}
.music-toggle:hover, :global(body:has(.music-player.playing, #music-panel:popover-open) .music-toggle) {
  color: var(--vp-c-accent);
}
</style>

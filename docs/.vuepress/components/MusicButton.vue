<script setup>
import playlist from '../music/playlist.js'
import SiteIcon from './SiteIcon.vue'
</script>

<template>
  <button v-if="playlist.length" class="music-toggle" type="button" popovertarget="music-panel" aria-label="音乐播放器" title="音乐播放器">
    <SiteIcon name="music" />
    <span class="levels" aria-hidden="true"><i></i><i></i><i></i><i></i></span>
  </button>
</template>

<style scoped>
.music-toggle {
  display: grid;
  place-items: center;
  padding: 6px;
  border-radius: 9px;
  border: 0;
  background: transparent;
  color: var(--vp-c-text);
  cursor: pointer;
}
.music-toggle:hover, :global(body:has(#music-panel:popover-open) .music-toggle) {
  color: var(--vp-c-accent);
  background: var(--vp-c-accent-soft);
}
.levels {
  display: none;
  width: 20px;
  height: 20px;
  align-items: center;
  justify-content: space-evenly;
  color: var(--vp-c-accent);
}
:global(body:has(.music-player.playing) .music-toggle svg) { display: none; }
:global(body:has(.music-player.playing) .music-toggle .levels) { display: flex; }
.levels i {
  width: 2.5px;
  height: 15px;
  background: currentColor;
  border-radius: 2px;
}
.levels i:nth-child(1) { height: 9px; animation-delay: -.4s; }
.levels i:nth-child(2) { animation-delay: -.2s; }
.levels i:nth-child(3) { height: 12px; animation-delay: -.6s; }
@media (prefers-reduced-motion: no-preference) {
  .levels i { animation: pulse .6s ease-in-out infinite alternate; }
}
@keyframes pulse { to { transform: scaleY(.35); } }
</style>

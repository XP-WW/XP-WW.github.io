<script setup>
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { weatherOptions } from './useLakeScenery.js'

const props = defineProps({ weather: String })
const emit = defineEmits(['select'])
const root = ref(null)
const trigger = ref(null)
const open = ref(false)
const current = computed(() => weatherOptions.find(({ id }) => props.weather === id))

function dismiss() {
  open.value = false
  trigger.value.focus({ preventScroll: true })
}

function closeOutside(event) {
  if (open.value && !root.value.contains(event.target)) open.value = false
}

onMounted(() => {
  document.addEventListener('pointerdown', closeOutside)
  document.addEventListener('focusin', closeOutside)
})
onBeforeUnmount(() => {
  document.removeEventListener('pointerdown', closeOutside)
  document.removeEventListener('focusin', closeOutside)
})
</script>

<template>
  <div ref="root" class="weather-picker" @keydown.esc.stop="dismiss">
    <button ref="trigger" type="button" :class="{ active: open }" :aria-expanded="open"
      :aria-label="'湖畔天气 · ' + current.label" :title="'湖畔天气 · ' + current.label" @click="open = !open">
      <svg viewBox="0 0 24 24" aria-hidden="true"><path :d="current.icon" /></svg>
    </button>
    <div v-if="open" role="group" aria-label="湖畔天气" class="weather-options">
      <button v-for="option in weatherOptions" :key="option.id" type="button"
        :aria-pressed="weather === option.id" @click="emit('select', option.id); dismiss()">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path :d="option.icon" /></svg>
        {{ option.label }}
      </button>
    </div>
  </div>
</template>

<style scoped lang="scss">
.weather-picker {
  button {
    border: 0;
    font: inherit;
    font-weight: 550;
    background: transparent;
    color: inherit;
    cursor: pointer;
    padding: 0;
    display: grid;
    place-items: center;
    &:focus-visible { outline: 2px solid currentColor; outline-offset: -2px; }
  }
  > button {
    width: var(--weather-width, 40px);
    height: var(--weather-height, 38px);
    border-radius: 50%;
    &:hover, &.active { background: #ffffff25; }
  }
  svg {
    width: 19px;
    height: 19px;
    fill: none;
    stroke: currentColor;
    stroke-width: 1.9;
    stroke-linecap: round;
    stroke-linejoin: round;
  }
}

.weather-options {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  position: absolute;
  top: calc(100% + 8px);
  right: 0;
  width: min(234px, 84vw);
  box-sizing: border-box;
  padding: 7px;
  border-radius: 18px;
  background: var(--vp-c-bg-elv);
  color: var(--vp-c-text);
  box-shadow: 0 8px 28px #02132d42, inset 0 0 0 1px var(--vp-c-border);
  gap: 4px;
  button {
    padding: 9px 0;
    font-size: .8rem;
    line-height: 1.4;
    gap: 5px;
    border-radius: 12px;
    &:hover { background: var(--vp-c-bg-soft); }
    &[aria-pressed=true] { background: var(--vp-c-accent-bg); color: #fff; }
  }
}
</style>

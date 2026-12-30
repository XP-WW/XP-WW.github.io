<script setup>
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { seasons, weatherOptions } from './useLakeScenery.js'

const props = defineProps({ weather: String, season: String, choice: String })
const emit = defineEmits(['select', 'season'])
const root = ref(null)
const trigger = ref(null)
const open = ref(false)
const current = computed(() => weatherOptions.find(({ id }) => props.weather === id))
const seasonName = computed(() => seasons.find(({ id }) => props.season === id)?.label)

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
      :aria-label="'湖畔天气 · ' + current.label + ' · 四季' + seasonName" :title="'天气与四季 · ' + current.label + ' · ' + seasonName" @click="open = !open">
      <svg viewBox="0 0 24 24" aria-hidden="true"><path :d="current.icon" /></svg>
    </button>
    <div v-if="open" class="weather-options">
      <strong>天气</strong>
      <div role="group" aria-label="湖畔天气">
        <button v-for="option in weatherOptions" :key="option.id" type="button"
          :aria-pressed="weather === option.id" @click="emit('select', option.id); dismiss()">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path :d="option.icon" /></svg>
          {{ option.label }}
        </button>
      </div>
      <strong>四季<span v-if="choice === 'auto'">成都 · {{ seasonName }}</span></strong>
      <div role="group" aria-label="四季主题" class="seasons">
        <button v-for="option in seasons" :key="option.id" type="button"
          :aria-pressed="choice === option.id" @click="emit('season', option.id); dismiss()">
          <i :class="option.id" aria-hidden="true" />{{ option.label }}
        </button>
      </div>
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
  strong { display: flex; justify-content: space-between; font-size: .8rem; padding: 5px 8px; }
  strong + div + strong { margin: 2px 0; border-top: 1px solid var(--vp-c-border); padding-top: 6px; }
  span { color: var(--vp-c-text-mute); font-weight: 400; }
  [role=group] { display: grid; grid-template-columns: repeat(3, 1fr); gap: 4px; }
  .seasons button { display: flex; justify-content: center; align-items: center; }
  i { width: 8px; height: 8px; background: #98a2ba; border-radius: 2px; box-shadow: 0 0 0 1px #858fb677; }
  .auto { background: linear-gradient(120deg,#fa75a5 25%,#3fccb6 25% 50%,#fe9938 50% 75%,#aad8ff 75%); }
  .spring { background: #fa75a5; }
  .summer { background: #3fccb6; }
  .autumn { background: #fe9938; }
  .winter { background: #aad8ff; }
  position: absolute;
  top: calc(100% + 8px);
  right: 0;
  width: min(250px, 84vw);
  max-height: min(258px, 100dvh - 130px);
  overflow-y: auto;
  box-sizing: border-box;
  padding: 7px;
  border-radius: 18px;
  background: var(--vp-c-bg-elv);
  color: var(--vp-c-text);
  box-shadow: 0 8px 28px #02132d42, inset 0 0 0 1px var(--vp-c-border);
  button {
    padding: 6px 0;
    font-size: .8rem;
    line-height: 1.4;
    gap: 5px;
    border-radius: 12px;
    &:hover { background: var(--vp-c-bg-soft); }
    &[aria-pressed=true] { background: var(--vp-c-accent-bg); color: #fff; }
  }
}
</style>

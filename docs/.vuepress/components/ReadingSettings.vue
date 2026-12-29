<script setup>
import { onMounted, ref } from 'vue'
import SiteIcon from './SiteIcon.vue'

const storageKey = 'SUHE_READING_SETTINGS'
const groups = {
  size: { label: '字号', choices: { small: '小', normal: '标准', large: '大', extra: '特大' } },
  spacing: { label: '行距', choices: { compact: '紧凑', normal: '标准', wide: '宽松' } }
}
const defaults = { size: 'normal', spacing: 'normal' }
const settings = ref({ ...defaults })
const expanded = ref(false)
const trigger = ref(null)
const temporary = ref(false)

onMounted(() => {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey))
    for (const key in groups) {
      const value = saved?.[key]
      if (typeof value === 'string' && Object.hasOwn(groups[key].choices, value)) settings.value[key] = value
    }
  } catch { /* 旧数据损坏或存储不可用时沿用主题排版。 */ }
})

function apply(next) {
  settings.value = next
  try {
    if (next.size === defaults.size && next.spacing === defaults.spacing) {
      localStorage.removeItem(storageKey)
    } else {
      localStorage.setItem(storageKey, JSON.stringify(next))
    }
    temporary.value = false
  } catch {
    temporary.value = true
  }
}

function close() {
  if (!expanded.value) return
  expanded.value = false
  trigger.value?.focus({ preventScroll: true })
}
</script>

<template>
  <div class="reading-tools" :data-size="settings.size" :data-spacing="settings.spacing"
    @keydown.esc="close">
    <slot />
    <button ref="trigger" type="button" :aria-expanded="expanded" aria-controls="reading-settings"
      @click="expanded = !expanded">
      <SiteIcon :name="expanded ? 'close' : 'adjust'" :size="16" />
      {{ expanded ? '收起设置' : '阅读设置' }}
    </button>
    <div v-show="expanded" id="reading-settings" class="settings-panel">
      <div v-for="(group, key) in groups" :key="key" class="choices" role="radiogroup"
        :aria-label="group.label">
        <span>{{ group.label }}</span>
        <label v-for="(label, value) in group.choices" :key="value">
          <input type="radio" :name="'reading-' + key" :value="value"
            :checked="settings[key] === value" @change="apply({ ...settings, [key]: value })">
          <span>{{ label }}</span>
        </label>
      </div>
      <button type="button" @click="apply({ ...defaults })">
        <SiteIcon name="reset" :size="15" />恢复默认
      </button>
      <span v-if="temporary" role="status">浏览器无法保存设置，本页仍可使用。</span>
    </div>
  </div>
</template>

<style scoped lang="scss">
.reading-tools, .settings-panel {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px 16px;
  color: var(--vp-c-text-mute);
  font-size: .875rem;
}

button {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-height: 44px;
  padding: 0;
  border: none;
  background: none;
  color: inherit;
  font: inherit;
  cursor: pointer;
  &:hover, &[aria-expanded=true] { color: var(--vp-c-accent); }
}

.settings-panel {
  flex-basis: 100%;
  justify-content: space-between;
  padding: 8px 12px;
  border: 1px solid var(--vp-c-border);
  border-radius: 12px;
  background: var(--vp-c-bg-elv);
  [role=status] { flex-basis: 100%; }
}

.choices {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  > span { margin-inline-end: 8px; }

  label {
    position: relative;
    display: grid;
    place-items: center;
    min-width: 44px;
    min-height: 44px;
    span {
      min-width: 100%;
      border-radius: 8px;
      text-align: center;
      line-height: 2.25rem;
    }
    &:hover span { background: var(--vp-c-accent-soft); }
  }
  input {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    margin: 0;
    opacity: 0;
    cursor: pointer;
    &:checked + span {
      background: var(--vp-c-accent-bg);
      color: var(--vp-c-accent-text);
      font-weight: 600;
    }
    &:focus-visible + span { outline: 2px solid var(--vp-c-accent); outline-offset: 1px; }
  }
}

@media print {
  .reading-tools { display: none; }
}

@media (max-width: 600px) {
  .settings-panel { justify-content: flex-end; }
  .choices { flex-basis: 100%; }
  .choices label { flex: 1; }
}

@media (forced-colors: active) {
  .choices input:checked + span { text-decoration: underline; }
}
</style>

<style lang="scss">
// Hope 把 contentBefore 放在正文同级。只调整直接的 Markdown 文本，保留实验、代码块和标题的原始排版。
@media screen {
  @each $size, $value in (small: .875rem, large: 1.125rem, extra: 1.25rem) {
    .reading-tools[data-size="#{$size}"] ~ #markdown-content > :is(p, ul, ol) {
      font-size: $value;
    }
  }
  @each $spacing, $value in (compact: 1.45, wide: 1.95) {
    .reading-tools[data-spacing="#{$spacing}"] ~ #markdown-content > :is(p, ul, ol) {
      line-height: $value;
    }
  }
}
</style>

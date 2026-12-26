<script setup>
import SiteIcon from './SiteIcon.vue'

defineProps({
  categories: { type: Array, required: true },
  label: { type: String, required: true },
  count: { type: Number, required: true },
  unit: { type: String, default: '个' },
})

const category = defineModel('category', { type: String, required: true })
const query = defineModel('query', { type: String, required: true })
</script>

<template>
  <div class="filters" :class="{ 'single-row': categories.length <= 5 }">
    <div class="categories" role="group" :aria-label="label + '分类'">
      <button
        v-for="item in categories" :key="item"
        type="button" :aria-pressed="category === item"
        @click="category = item"
      >{{ item }}</button>
    </div>
    <label class="search">
      <SiteIcon name="search" :size="19" />
      <input
        v-model="query" type="search"
        :placeholder="'搜索' + label + '或关键词'" :aria-label="'搜索' + label"
        @keydown.esc="query = ''"
      />
    </label>
  </div>
  <div class="result-count" role="status">共 {{ count }} {{ unit }}{{ label }}</div>
</template>

<style scoped lang="scss">
.filters, .categories, .search {
  display: flex;
  align-items: center;
}

.filters {
  justify-content: space-between;
  gap: 14px 18px;
  flex-wrap: wrap;
}

.categories {
  flex-wrap: wrap;
  gap: 5px;
}

.categories button {
  padding: 10px 16px;
  border: none;
  border-radius: 10px;
  color: var(--vp-c-text-mute);
  background: transparent;
  cursor: pointer;
  font-size: .94rem;
  font-weight: 550;
  transition: background .16s;
  &:hover { background: var(--vp-c-accent-soft); }
  &[aria-pressed='true'] {
    background: var(--vp-c-accent-bg);
    color: var(--vp-c-accent-text);
  }
}

.search {
  gap: 8px;
  padding: 0 14px;
  height: 44px;
  width: 300px;
  border: 1px solid var(--vp-c-border);
  border-radius: 12px;
  background: var(--vp-c-bg-elv);
  color: var(--vp-c-text-subtle);

  &:focus-within {
    border-color: var(--vp-c-accent);
    box-shadow: 0 0 0 3px var(--vp-c-accent-soft);
  }

  input {
    width: 100%;
    min-width: 0;
    color: var(--vp-c-text);
    font-size: .95rem;
    background: transparent;
    border: none;
    outline: none;
    &::placeholder { color: var(--vp-c-text-subtle); }
  }
}

.result-count {
  color: var(--vp-c-text-subtle);
  font-size: .86rem;
  margin: 24px 0 12px;
}

@container (max-width: 895px) {
  .search { order: -1; width: 100%; }
  .search input { font-size: 1rem; }
}

@container (max-width: 600px) {
  .single-row .categories { justify-content: space-between; width: 100%; gap: 2px; }
  .single-row button { font-size: .85rem; padding: 10px 1.6cqw; }
}

@container (max-width: 560px) {
  .filters:not(.single-row) .categories {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    width: 100%;
    button { font-size: .875rem; padding: 10px 4px; }
  }
  .result-count { margin-top: 17px; }
}

@container (max-width: 275px) {
  .filters:not(.single-row) .categories { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}
</style>

<script setup>
import { computed, ref } from 'vue'
import milestones from '../data/updates.js'
import SiteIcon from './SiteIcon.vue'

const icons = {
  'mise-desk': '/projects/misedesk.svg',
  spy: '/projects/spy.png',
  'heartcade-releases': '/projects/heartcade.png',
}
const releases = milestones
  .filter(({ type }) => type === '项目发布')
  .sort((a, b) => Date.parse(b.date) - Date.parse(a.date))
  .map((event) => {
    const repo = event.link.match(/\/([^/]+)\/releases\//)?.[1]
    const project = event.title.split(/\s+v?\d/i)[0]
    return { ...event, project, icon: icons[repo] }
  })
const projects = ['全部', ...new Set(releases.map((item) => item.project))]
const selected = ref('全部')
const visible = computed(() => selected.value === '全部'
  ? releases
  : releases.filter((item) => item.project === selected.value))
</script>

<template>
  <section v-if="releases.length" class="release-history" aria-labelledby="release-heading">
    <div class="section-head">
      <h2 id="release-heading" class="section-title"><SiteIcon name="projects" :size="24" />项目时间线</h2>
      <span role="status">{{ visible.length }} 次发布</span>
    </div>
    <div class="panel">
      <div class="projects" role="group" aria-label="按项目筛选">
        <button v-for="project in projects" :key="project" type="button" :aria-pressed="selected === project"
          @click="selected = project">{{ project }}</button>
      </div>
      <ol>
        <li v-for="item in visible" :key="item.link">
          <a :href="item.link" target="_blank" rel="noopener noreferrer">
            <time :datetime="item.date">
              {{ item.date.slice(0, 10).replaceAll('-', '.') }}
              <span>{{ item.date.slice(11, 16) }}</span>
            </time>
            <span class="node">
              <img v-if="item.icon" :src="item.icon" alt="" width="32" height="32" />
              <SiteIcon v-else name="code" />
            </span>
            <div class="release">
              <h3>{{ item.title }}</h3>
              <p>{{ item.summary }}</p>
            </div>
            <SiteIcon class="out" name="external" :size="20" />
          </a>
        </li>
      </ol>
    </div>
  </section>
</template>

<style scoped lang="scss">
.release-history { min-width: 0; }
.section-head > span {
  color: var(--vp-c-text-subtle);
  font-size: .9rem;
}
.panel { padding: clamp(16px, 2.4vw, 32px); }
.projects {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  padding-bottom: 18px;
  margin-bottom: 8px;
  border-bottom: 1px solid var(--vp-c-border);
  button {
    padding: 10px 16px;
    border: 0;
    border-radius: 10px;
    font: inherit;
    font-size: .92rem;
    font-weight: 550;
    color: var(--vp-c-text-mute);
    background: transparent;
    cursor: pointer;
    &:hover { background: var(--vp-c-bg-soft); }
    &[aria-pressed='true'] { color: var(--vp-c-accent-text); background: var(--vp-c-accent-bg); }
  }
}
ol { margin: 0; padding: 0; list-style: none; }
li {
  --gap: clamp(16px, 2.4vw, 36px);
  --size: 46px;
  --date: 100px;
  position: relative;
  &:not(:last-child)::before {
    content: '';
    position: absolute;
    left: calc(var(--date) + var(--gap) + var(--size) / 2);
    top: 40px;
    height: 100%;
    width: 1px;
    background: var(--vp-c-border);
    pointer-events: none;
  }
  a {
    display: grid;
    align-items: start;
    grid-template-columns: var(--date) var(--size) minmax(0, 1fr) auto;
    gap: var(--gap);
    color: inherit;
    padding: 22px 0;
    &:hover, &:focus-visible {
      .node { border-color: var(--vp-c-accent); }
      h3, .out { color: var(--vp-c-accent); }
    }
  }
  &:last-child a { padding-bottom: 0; }
}
time {
  color: var(--vp-c-text-mute);
  text-align: right;
  line-height: 1.8;
  font-size: .9rem;
  font-variant-numeric: tabular-nums;
  span { display: block; color: var(--vp-c-text-subtle); font-size: .8rem; }
}
.node {
  display: grid;
  place-items: center;
  position: relative;
  width: var(--size);
  height: var(--size);
  border-radius: 50%;
  border: 1px solid var(--vp-c-border);
  background: var(--vp-c-bg-elv);
  color: var(--vp-c-accent);
  img { width: 70%; height: 70%; object-fit: contain; border-radius: 28%; }
}
.release {
  overflow-wrap: anywhere;
  h3 { font-size: 1.09rem; line-height: 1.5; }
  p { margin: 6px 0 0; color: var(--vp-c-text-mute); line-height: 1.75; font-size: .92rem; }
}
.out { margin-top: 3px; color: var(--vp-c-text-subtle); }
@media (max-width: 719px) {
  .projects {
    gap: 3px;
    padding-bottom: 12px;
    button { padding: 10px 9px; font-size: .83rem; }
  }
  li {
    --size: 36px;
    --date: 0px;
    --gap: 0px;
    a {
      grid-template-columns: var(--size) minmax(0, 1fr) auto;
      gap: 2px 12px;
      padding: 15px 0;
    }
  }
  time {
    grid-column: 2;
    text-align: left;
    font-size: .76rem;
    span { display: inline; margin-left: 4px; font-size: inherit; }
  }
  .node { grid-row: 1 / 3; grid-column: 1; }
  .out { grid-row: 1; grid-column: 3; margin: 0; width: 18px; }
  .release {
    grid-column: 2 / -1;
    h3 { font-size: 1rem; }
    p { font-size: .86rem; }
  }
}
</style>

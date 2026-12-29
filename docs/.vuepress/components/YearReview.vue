<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import { AutoLink, RouteLink, useRoute } from 'vuepress/client'
import { updates } from '@temp/updates.js'
import activity from '../data/githubActivity.json'
import { places } from '../data/places.js'
import { reviewYear, reviewYears } from './yearReview.js'
import SiteIcon from './SiteIcon.vue'

const route = useRoute()
const years = reviewYears(activity, updates, places)
const year = ref(years[0])
const selected = ref(null)
const region = ref('')
const regions = [...new Set(places.map(place => place.region))].map(name => ({
  name, places: places.filter(place => place.region === name),
})).sort((a, b) => b.places.length - a.places.length)
const cities = computed(() => regions.find(item => item.name === region.value)?.places ?? places)
const report = computed(() => reviewYear(year.value, activity, updates, places))
const maximum = computed(() => Math.max(1, ...report.value.months.map(month => month.count)))
const detail = computed(() => selected.value ?? report.value)
const sections = computed(() => [
  { label: '项目发布', icon: 'projects', entries: report.value.releases, path: '/projects.html' },
  { label: '站点更新', icon: 'activity', entries: report.value.changes, path: '/updates.html' },
  { label: '文章', icon: 'article', entries: report.value.articles, path: '/article/' },
].filter(section => section.entries.length))
const placePath = ({ name }) => '/footprints.html?place=' + encodeURIComponent(name)

onMounted(() => watch(() => route.query.year, value => {
  year.value = years.includes(value) ? value : years[0]
  selected.value = null
}, { immediate: true }))
</script>

<template>
  <div class="year-review">
    <header class="cover">
      <div class="heading">
        <span>苏禾的年度报告</span>
        <nav v-if="years.length > 1" aria-label="选择年份">
          <RouteLink v-for="y in years" :key="y" :to="'/year.html?year=' + y"
            :class="{ chosen: year === y }">{{ y }}</RouteLink>
        </nav>
      </div>
      <h1>{{ year }}<span> 年度回顾</span></h1>
      <dl>
        <div><dt>GitHub 贡献</dt><dd>{{ report.covered ? report.total : '—' }}</dd></div>
        <div><dt>项目发布</dt><dd>{{ report.releases.length }}</dd></div>
        <div><dt>站点更新</dt><dd>{{ report.changes.length }}</dd></div>
        <div><dt>发布文章</dt><dd>{{ report.articles.length }}</dd></div>
      </dl>
    </header>
    <div class="columns">
      <section class="panel activity">
        <div class="section-head">
          <h2 class="section-title"><SiteIcon name="github" />代码日历</h2>
          <RouteLink class="text-link" to="/footprints.html#github-heading">热力图<SiteIcon name="arrow" :size="16" /></RouteLink>
        </div>
        <template v-if="report.covered">
          <div class="details" role="status">
            <strong>{{ selected ? selected.number + ' 月' : year + ' 年' }}</strong>
            <span>{{ detail.count ?? report.total }} 次贡献 · 活跃 {{ detail.active }} 天</span>
            <small v-if="detail.peak">单日最高 {{ detail.peak.count }} 次，{{ detail.peak.date.slice(5).replace('-', '/') }}</small>
          </div>
          <div class="months" role="group" aria-label="按月查看贡献，再次选择恢复全年">
            <button v-for="month in report.months" :key="month.key" type="button"
              :aria-label="month.number + ' 月，' + (month.covered ? month.count + ' 次贡献' : '暂无数据')"
              :disabled="!month.covered" :aria-pressed="selected?.key === month.key"
              @click="selected = selected?.key === month.key ? null : month">
              <span>{{ month.covered ? month.count : '—' }}</span>
              <span class="column"><i v-if="month.count" :style="{ height: month.count / maximum * 100 + '%' }"></i></span>
              <b>{{ month.number }}</b>
            </button>
          </div>
          <p class="source">GitHub 公开记录 · {{ report.start }} 至 {{ report.end }}</p>
        </template>
        <p v-else>现有 GitHub 贡献快照未覆盖这一年。</p>
      </section>
      <section class="panel travel">
        <div class="section-head">
          <h2 class="section-title"><SiteIcon name="pin" />旅行足迹</h2>
          <RouteLink class="text-link" to="/footprints.html">地图<SiteIcon name="arrow" :size="16" /></RouteLink>
        </div>
        <div v-if="report.firstVisits.length" class="visits">
          <strong>{{ year }} 年首次到访</strong>
          <RouteLink v-for="place in report.firstVisits" :key="place.name" :to="placePath(place)">
            {{ place.name }} · {{ place.visitedAt.slice(5).replace('-', '/') }}
          </RouteLink>
        </div>
        <p v-else class="source">暂无标注 {{ year }} 年首次到访的地点。</p>
        <div class="filters" role="group" aria-label="按省市查看所有年份的足迹">
          <button type="button" :aria-pressed="!region" @click="region = ''">累计 {{ places.length }} 处</button>
          <button v-for="item in regions" :key="item.name" type="button" :aria-pressed="region === item.name"
            @click="region = item.name">{{ item.name }} {{ item.places.length }}</button>
        </div>
        <div class="places">
          <RouteLink v-for="place in cities" :key="place.name" :to="placePath(place)">{{ place.name }}</RouteLink>
        </div>
      </section>

      <section v-for="section in sections" :key="section.label" class="panel events">
        <div class="section-head">
          <h2 class="section-title"><SiteIcon :name="section.icon" />{{ section.label }}</h2>
          <RouteLink class="text-link" :to="section.path">查看全部<SiteIcon name="arrow" :size="16" /></RouteLink>
        </div>
        <ol>
          <li v-for="item in section.entries" :key="item.link + item.date">
            <AutoLink class="no-external-link-icon" :config="{ link: item.link, text: item.title }">
              <time :datetime="item.date">{{ item.date.slice(5, 10).replace('-', '/') }}</time>
              <span>{{ item.title }}</span>
              <SiteIcon :name="item.link.startsWith('/') ? 'arrow' : 'external'" :size="16" />
            </AutoLink>
          </li>
        </ol>
      </section>
    </div>
  </div>
</template>

<style scoped lang="scss">
.year-review {
  max-width: 1240px;
  margin: auto;
  font-variant-numeric: tabular-nums;
  button { font: inherit; border: none; background: none; color: inherit; cursor: pointer; }
  button:disabled { cursor: default; opacity: .55; }
}
.cover {
  color: #fff;
  border-radius: 22px;
  padding: clamp(22px, 4vw, 54px);
  background: linear-gradient(90deg, #101939ee, #13194396 48%, #18173e22), url('/lakeside-night.webp') center 53% / cover;
  .heading, nav { display: flex; align-items: center; flex-wrap: wrap; gap: 12px; }
  .heading { justify-content: space-between; font-weight: 550; letter-spacing: .08em; }
  nav { gap: 4px; border-radius: 12px; background: #121a3fa8; padding: 4px; }
  a { padding: 8px 12px; color: white; border-radius: 9px; letter-spacing: 0; }
  .chosen, a:hover { background: #ffffff38; }
  h1 {
    font: 750 clamp(4rem, 7vw, 6.5rem)/1.1 ui-rounded, system-ui, sans-serif;
    letter-spacing: -.055em;
    margin: 14px 0 25px;
    span { font-size: .32em; letter-spacing: .04em; }
  }
}
dl {
  display: flex; flex-wrap: wrap; gap: clamp(20px, 4vw, 64px); margin: 0;
  div { display: flex; flex-direction: column-reverse; gap: 4px; }
  dt { font-size: .9rem; color: #e8f2ff; }
  dd { margin: 0; font-size: 1.95rem; font-weight: 680; line-height: 1.2; }
}
.columns { display: grid; grid-template-columns: minmax(0, 1.08fr) minmax(0, 1fr); gap: var(--card-gap); margin-top: var(--card-gap); }
.panel {
  padding: clamp(18px, 2.4vw, 30px);
  .section-head { margin: 0 0 18px; }
}
.details, .visits, .filters, .places { display: flex; align-items: center; flex-wrap: wrap; gap: 6px 12px; }
.details {
  strong { color: var(--vp-c-accent); }
  span { font-size: .95rem; }
  small { margin-left: auto; color: var(--vp-c-text-mute); }
}
.months {
  display: grid;
  grid-template-columns: repeat(12, minmax(0, 1fr));
  margin: 20px -4px 16px;
  button {
    display: grid;
    grid-template-rows: auto 116px auto;
    gap: 8px;
    padding: 6px 0;
    border-radius: 8px;
    font-size: .8rem;
    color: var(--vp-c-text-mute);
    &:enabled:hover, &[aria-pressed=true] { background: var(--vp-c-accent-soft); color: var(--vp-c-accent); }
    b { font-weight: 550; }
  }
  .column, i { display: block; border-radius: 5px; }
  .column {
    position: relative;
    width: 60%;
    max-width: 26px;
    margin: auto;
    height: 100%;
    background: color-mix(in srgb, var(--vp-c-text) 7%, transparent);
  }
  i { position: absolute; bottom: 0; width: 100%; min-height: 5px; background: linear-gradient(#20bca6, #3675d8); }
}
.source { font-size: .84rem; margin: 0; color: var(--vp-c-text-subtle); line-height: 1.7; }
.visits { font-size: .9rem; }
.filters {
  font-size: .86rem; gap: 6px; margin: 14px 0;
  button {
    padding: 8px 11px;
    background: var(--vp-c-bg-soft);
    border-radius: 10px;
    &:hover { color: var(--vp-c-accent); }
    &[aria-pressed=true] { color: var(--vp-c-accent-text); background: var(--vp-c-accent-bg); }
  }
}
.places {
  gap: 0 15px;
  a { padding: 6px 0; font-size: .92rem; color: var(--vp-c-text-mute); }
  a:hover { color: var(--vp-c-accent); text-decoration: underline; }
}
ol {
  list-style: none; margin: 0; padding: 0;
  a { display: flex; align-items: baseline; gap: 16px; color: inherit; padding: 14px 0; font-weight: 550; }
  a:hover { color: var(--vp-c-accent); }
  svg { margin-left: auto; align-self: center; }
  time { color: var(--vp-c-text-subtle); font-size: .84rem; font-weight: 450; }
  li + li { border-top: 1px solid var(--vp-c-border); }
}
@media (max-width: 899px) {
  .columns { grid-template-columns: minmax(0, 1fr); }
  .cover { background-image: linear-gradient(90deg, #101939e6, #16144077), url('/lakeside-night.webp'); }
}
@media (max-width: 550px) {
  .panel { padding: 16px; }
  .details small { width: 100%; }
  .months button { font-size: .72rem; grid-template-rows: auto 86px auto; }
  dl {
    display: grid; grid-template-columns: repeat(2, 1fr); gap: 12px;
    dt { font-size: .8rem; }
    dd { font-size: 1.6rem; }
  }
  .cover h1 { margin: 12px 0 18px; }
  ol a { gap: 10px; font-size: .9rem; }
}
</style>

<script setup>
import { computed, nextTick, ref } from 'vue'
import snapshot from '../data/githubActivity.json'
import SiteIcon from './SiteIcon.vue'

const week = ['日', '一', '二', '三', '四', '五', '六']
const thresholds = [0, 1, 4, 10, 20]
const calendar = []
// 按日历日期计算，避免访客时区造成日期偏移。
for (let t = Date.parse(snapshot.start); t <= Date.parse(snapshot.end); t += 86400000) {
  const day = new Date(t)
  const date = day.toISOString().slice(0, 10)
  const count = snapshot.days[date] ?? 0
  const weekday = day.getUTCDay()
  calendar.push({
    count, date, weekday,
    label: `${date} 周${week[weekday]}，${count} 次贡献`,
    level: thresholds.findLastIndex((n) => count >= n),
  })
}

const annual = ref(false)
const days = computed(() => annual.value ? calendar : calendar.slice(-84))
const active = computed(() => days.value.filter((day) => day.count))
const total = computed(() => active.value.reduce((sum, day) => sum + day.count, 0))
const latest = computed(() => active.value.slice(-6).reverse())
const maxCount = computed(() => Math.max(1, ...latest.value.map((day) => day.count)))
const columns = computed(() => Math.ceil((days.value[0].weekday + days.value.length) / 7))
const months = computed(() => {
  const labels = []
  days.value.forEach((day, i) => {
    const col = Math.floor((days.value[0].weekday + i) / 7)
    if (day.date.endsWith('-01') && col < columns.value - 1) {
      labels.push({ col, text: Number(day.date.slice(5, 7)) + '月' })
    }
  })
  if (labels[0]?.col >= 3) {
    labels.unshift({ col: 0, text: Number(days.value[0].date.slice(5, 7)) + '月' })
  }
  return labels
})

const grid = ref(null)
const selected = ref(calendar.at(-1))
const preview = ref(null)
const current = computed(() => preview.value ?? selected.value)

async function changeRange(year) {
  annual.value = year
  preview.value = null
  selected.value = calendar.at(-1)
  await nextTick()
  grid.value.scrollLeft = grid.value.scrollWidth
}

async function navigate(event) {
  const shift = { ArrowLeft: -7, ArrowRight: 7, ArrowUp: -1, ArrowDown: 1 }[event.key]
  if (!shift) return
  event.preventDefault()
  const index = days.value.findIndex((day) => day.date === selected.value.date)
  preview.value = null
  selected.value = days.value[index + shift] ?? selected.value
  await nextTick()
  grid.value.querySelector('[tabindex="0"]')?.focus()
}
</script>

<template>
  <section class="github-activity" aria-labelledby="github-heading">
    <div class="section-head">
      <h2 id="github-heading" class="section-title"><SiteIcon name="github" :size="24" />GitHub 热力图</h2>
      <a class="text-link" :href="'https://github.com/' + snapshot.account" target="_blank" rel="noopener noreferrer">
        @{{ snapshot.account }} <SiteIcon name="external" :size="16" />
      </a>
    </div>
    <div class="panel" :class="{ annual }">
      <div class="overview">
        <div class="summary" role="status">
          <strong>{{ total }}</strong> 次贡献
          <span>活跃 {{ active.length }} 天</span>
        </div>
        <div class="ranges" role="group" aria-label="贡献统计范围">
          <button type="button" :aria-pressed="!annual" @click="changeRange(false)">近 12 周</button>
          <button type="button" :aria-pressed="annual" @click="changeRange(true)">近一年</button>
        </div>
      </div>
      <div class="charts">
        <div class="calendar">
          <div class="weekdays" aria-hidden="true">
            <span v-for="(label, i) in week" :key="label">{{ i % 2 ? label : '' }}</span>
          </div>
          <div ref="grid" class="scroll-area" :style="{ '--weeks': columns }">
            <div class="months" aria-hidden="true">
              <span v-for="month in months" :key="month.col" :style="{ gridColumn: month.col + 1 }">{{ month.text }}</span>
            </div>
            <div class="days" role="group" aria-label="每日贡献，用方向键查看相邻日期"
              @keydown="navigate" @pointerleave="preview = null">
              <span v-for="n in days[0].weekday" :key="n" aria-hidden="true"></span>
              <button v-for="day in days" :key="day.date" type="button"
                :data-level="day.level" :aria-label="day.label"
                :class="{ highlighted: current.date === day.date }"
                :tabindex="selected.date === day.date ? 0 : -1"
                @pointerenter="preview = day" @focus="selected = day" @click="selected = day" />
            </div>
          </div>
          <div class="readout">
            <span role="status">{{ current.label }}</span>
            <span class="legend" aria-label="颜色从浅到深代表贡献次数从少到多">
              少 <i v-for="(n, i) in thresholds" :key="i" :data-level="i" :title="n + ' 次起'"></i> 多
            </span>
          </div>
        </div>
        <div v-if="!annual && latest.length" class="recent">
          <h3>最近活跃日</h3>
          <button v-for="day in latest" :key="day.date" type="button"
            :aria-label="day.label" :aria-pressed="selected.date === day.date"
            @click="selected = day" @pointerenter="preview = day" @pointerleave="preview = null">
            <time :datetime="day.date">{{ day.date.slice(5).replace('-', '/') }}</time>
            <span class="bar"><i :style="{ width: day.count / maxCount * 100 + '%' }"></i></span>
            <span>{{ day.count }} 次</span>
          </button>
        </div>
      </div>
      <p class="source">
        GitHub 个人主页公开的贡献记录
        <span>{{ days[0].date }} 至 {{ snapshot.end }}</span>
      </p>
    </div>
  </section>
</template>

<style scoped lang="scss">
#github-heading { scroll-margin-top: calc(var(--navbar-height) + 16px); }
.github-activity {
  min-width: 0;
  --empty: color-mix(in srgb, var(--vp-c-text) 7%, var(--vp-c-bg-elv));
  --aqua: #16a98d;
  --blue: #3062ce;
  [data-theme='dark'] & { --aqua: #33c9b5; --blue: #81a7ff; }
}
.panel {
  padding: clamp(16px, 2.4vw, 32px);
  font-variant-numeric: tabular-nums;
  button { padding: 0; border: 0; font: inherit; background: none; cursor: pointer; color: inherit; }
}
.overview, .readout, .source {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
}
.summary {
  font-size: 1.02rem;
  strong { margin-right: 2px; font-size: 1.8rem; letter-spacing: -.04em; }
  span { margin-left: 12px; font-size: .92rem; color: var(--vp-c-text-mute); }
}
.ranges {
  display: inline-flex;
  padding: 3px;
  background: var(--vp-c-bg-soft);
  border-radius: 11px;
  button {
    border-radius: 8px;
    font-weight: 550;
    font-size: .88rem;
    padding: 9px 16px;
    color: var(--vp-c-text-mute);
    &:hover { color: var(--vp-c-accent); }
    &[aria-pressed='true'] {
      color: var(--vp-c-accent);
      background: var(--vp-c-bg-elv);
      box-shadow: 0 2px 6px #10254214;
    }
  }
}
.charts {
  display: grid;
  grid-template-columns: minmax(0, 1.25fr) minmax(0, 1fr);
  gap: clamp(24px, 5vw, 86px);
  margin-top: 22px;
}
.calendar {
  --size: clamp(22px, 2vw, 29px);
  --gap: 5px;
  display: grid;
  grid-template-columns: 22px minmax(0, 1fr);
  font-size: .8rem;
  color: var(--vp-c-text-subtle);
  &:only-child { grid-column: 1 / -1; }
}
.annual .calendar { --size: clamp(13px, 1.5vw, 23px); --gap: 4px; }
.weekdays, .days {
  display: grid;
  grid-template-rows: repeat(7, var(--size));
  gap: var(--gap);
}
.weekdays { margin-top: 30px; align-items: center; }
.scroll-area { overflow-x: auto; padding: 0 4px 5px; scrollbar-width: thin; }
.months, .days {
  display: grid;
  grid-template-columns: repeat(var(--weeks), minmax(0, 1fr));
  gap: var(--gap);
  .annual & { min-width: 840px; }
}
.months { white-space: nowrap; height: 30px; }
.days {
  grid-auto-flow: column;
  button {
    border-radius: 4px;
    background: var(--cell);
    &.highlighted, &:focus-visible { outline: 2px solid var(--vp-c-text); outline-offset: 1px; }
  }
}
[data-level='0'] { --cell: var(--empty); }
[data-level='1'] { --cell: color-mix(in srgb, var(--aqua) 47%, var(--vp-c-bg-elv)); }
[data-level='2'] { --cell: var(--aqua); }
[data-level='3'] { --cell: color-mix(in srgb, var(--aqua) 42%, var(--blue)); }
[data-level='4'] { --cell: var(--blue); }
.readout {
  grid-column: 1 / -1;
  margin-top: 12px;
  color: var(--vp-c-text-mute);
}
.legend {
  display: flex;
  align-items: center;
  gap: 4px;
  i { width: 12px; height: 12px; background: var(--cell); border-radius: 3px; }
}
.recent {
  h3 { line-height: 30px; font-weight: 600; font-size: 1rem; }
  button {
    width: 100%;
    display: grid;
    grid-template-columns: 44px minmax(0, 1fr) 48px;
    gap: 12px;
    align-items: center;
    height: clamp(34px, 3.1vw, 45px);
    font-size: .85rem;
    text-align: right;
    time { text-align: left; color: var(--vp-c-text-mute); }
    &[aria-pressed='true'], &:hover { color: var(--vp-c-accent); font-weight: 600; }
    &:hover i { filter: saturate(1.4); }
  }
}
.bar, .bar i {
  display: block;
  height: 10px;
  border-radius: 10px;
  background: var(--empty);
}
.bar i { min-width: 5px; background: linear-gradient(95deg, var(--aqua), var(--blue)); }
.source {
  margin: 20px 0 0;
  border-top: 1px solid var(--vp-c-border);
  padding-top: 16px;
  color: var(--vp-c-text-subtle);
  font-size: .8rem;
}
@media (max-width: 799px) {
  .charts { grid-template-columns: minmax(0, 1fr); gap: 18px; }
  .calendar { --gap: 4px; }
  .recent button { height: 34px; }
}
@media (max-width: 500px) {
  .section-head h2 { font-size: 1.12rem; gap: 7px; }
  .summary {
    font-size: .87rem;
    strong { font-size: 1.4rem; }
    span { display: block; margin-left: 0; font-size: .8rem; }
  }
  .ranges button { padding: 9px 12px; font-size: .81rem; }
  .calendar { --size: 19px; --gap: 3px; grid-template-columns: 16px minmax(0, 1fr); font-size: .74rem; }
  .legend i { width: 9px; height: 9px; border-radius: 2px; }
  .source { font-size: .75rem; }
}
</style>

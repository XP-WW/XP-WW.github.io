<script setup>
import { computed, nextTick, ref } from 'vue'
import SiteIcon from './SiteIcon.vue'

const cats = [
  { name: '年糕', coat: '#ffbd68', shade: '#d8763a', markings: 'M10 6h2v3h-2zM14 6h2v4h-2zM18 6h2v3h-2zM4 13h3v1H4zM23 13h3v1h-3z' },
  { name: '芝麻', coat: '#a6bada', shade: '#536487', markings: 'M5 3h2v1h2v1h1v1h4v2h-1v2h-1v5H7v-1H4v-2h1zM19 6h1V5h1V4h2V3h2v7h-3V9h-2V8h-1z' },
  { name: '布丁', coat: '#ffe2ae', shade: '#b78060', markings: 'M5 3h2v1h2v1h1v4H5zM20 5h1V4h2V3h2v6h-5zM8 10h5v2h4v-2h5v1h2v5h-4v2H10v-2H6v-5h2z' },
  { name: '芋圆', coat: '#ddc8fb', shade: '#9472bf', markings: 'M5 3h2v1h2v1h1v1h9v2h-2v1h-4v2h-2v1H8v-2H5zM23 14h3v1h-3zM22 16h4v1h-4z' },
]

const rounds = [
  {
    common: '西瓜', odd: '橘子', spy: 2,
    hints: [
      '我啃到最后，留下一弯绿月牙。', '我最喜欢拿勺挖正中间那一口。',
      '我剥完皮，正好每只猫分两瓣。', '我把黑籽吐成了一排小脚印。',
    ],
    reason: '橘子剥开就能分成一瓣瓣，另外三只吃的都是西瓜。',
  },
  {
    common: '星星', odd: '萤火虫', spy: 0,
    hints: [
      '那点小小的光，落在了我的鼻尖。', '我找到七颗，连起来像一把勺子。',
      '村里熄了灯，就能看见更多。', '我爬上最高的树，也够不着它。',
    ],
    reason: '星星远在天边，只有萤火虫能停在鼻尖。',
  },
  {
    common: '电梯', odd: '楼梯', spy: 3,
    hints: [
      '我最喜欢按下那个会发光的数字。', '叮的一声，门一开就到家了。',
      '我在纸箱里一动没动，就上了六楼。', '我一蹦就是两级，累了在拐角趴一会儿。',
    ],
    reason: '坐电梯可以原地不动，爬楼梯才要一级一级往上蹦。',
  },
]

const dialog = ref(null)
const grid = ref(null)
const again = ref(null)
const turn = ref(0)
const choice = ref(null)
const round = computed(() => rounds[turn.value])
let opener

async function deal(index) {
  turn.value = index
  choice.value = null
  await nextTick()
  dialog.value.scrollTop = 0
  grid.value.firstElementChild.focus({ preventScroll: true })
}

function open() {
  if (dialog.value.open) return
  opener = document.activeElement
  dialog.value.showModal()
  deal(0)
}

async function guess(index) {
  choice.value = index
  await nextTick()
  again.value.focus()
}

defineExpose({ open })
</script>

<template>
  <dialog ref="dialog" class="spy-demo" aria-label="谁是卧底" aria-describedby="spy-note"
    @click.self="dialog.close()" @close="opener?.focus({ preventScroll: true })">
    <div class="game">
      <header>
        <h2>谁是卧底？</h2>
        <span>{{ turn + 1 }} / {{ rounds.length }}</span>
        <button type="button" class="close" aria-label="关闭游戏" @click="dialog.close()">
          <SiteIcon name="close" :size="23" />
        </button>
      </header>
      <p id="spy-note" role="status" aria-atomic="true">
        <template v-if="choice === null">
          <strong>四只小猫，只有一只拿到了不同的词。</strong>
          听听它们怎么说，点出你怀疑的小猫。
        </template>
        <template v-else>
          <strong>{{ choice === round.spy ? '抓到啦！' : '猜错啦！' }}{{ cats[round.spy].name }}拿到的是「{{ round.odd }}」。</strong>
          {{ round.reason }}
        </template>
      </p>
      <div ref="grid" class="cats">
        <button v-for="(cat, i) in cats" :key="cat.name" type="button" class="cat"
          :class="{ odd: choice !== null && i === round.spy }" :style="{ '--coat': cat.coat }"
          :disabled="choice !== null" @click="guess(i)">
          <span class="name">
            <svg width="60" height="48" viewBox="0 0 30 24" fill="#332c45" shape-rendering="crispEdges" aria-hidden="true">
              <path d="M4 2H7V3H9V4H10V5H20V4H21V3H23V2H26V11H27V18H26V20H24V21H21V22H9V21H6V20H4V18H3V11H4Z" />
              <path :fill="cat.coat" d="M5 3H7V4H9V5H10V6H20V5H21V4H23V3H25V12H26V18H25V19H23V20H20V21H10V20H7V19H5V18H4V12H5Z" />
              <path :fill="cat.shade" :d="cat.markings" />
              <path fill="#ff98a2" d="M6 5h1v1h1v1h1v1H6zM24 5h-1v1h-1v1h-1v1h3zM6 16h3v1H6zM21 16h3v1h-3z" />
              <path fill="#fff6e6" d="M10 20v-2h1v-2h2v-1h4v1h2v2h1v3H10z" />
              <path d="M9 11h3v5H9zM18 11h3v5h-3zM14 16h2v2h-2zM12 17h1v1h1v1h-2zM18 17h-1v1h-1v1h2zM0 14h3v1H0zM1 18h2v-1h2v1H3v1H1zM27 14h3v1h-3zM25 17h2v1h2v1h-2v-1h-2z" />
              <path fill="white" d="M9 12h1v1H9zM18 12h1v1h-1z" />
              <path fill="#ec788a" d="M14 15h2v1h-2z" />
            </svg>
            <b>{{ cat.name }}</b>
            <small v-if="choice !== null">{{ i === round.spy ? round.odd : round.common }}</small>
          </span>
          <span>{{ round.hints[i] }}</span>
        </button>
      </div>
      <footer>
        <a class="text-link" href="https://spy.xpww.cn/" target="_blank" rel="noopener noreferrer">
          去官网和朋友玩 <SiteIcon name="external" :size="16" />
        </a>
        <button v-if="choice !== null" ref="again" type="button" class="site-button primary"
          @click="deal((turn + 1) % rounds.length)">再来一局</button>
      </footer>
    </div>
  </dialog>
</template>

<style scoped lang="scss">
dialog.spy-demo {
  width: min(540px, 100% - 28px);
  max-height: 90dvh;
  padding: 0;
  border: 0;
  border-radius: 22px;
  color: var(--vp-c-text);
  background: var(--vp-c-bg-elv);
  overscroll-behavior: contain;
  &::backdrop { background: rgb(8 16 35 / 65%); }
}

.game {
  padding: clamp(16px, 5vw, 26px);
  button { cursor: pointer; }
  :focus-visible { outline: 3px solid var(--vp-c-accent); outline-offset: 3px; }
}

header, footer, .name {
  display: flex;
  align-items: center;
  gap: 10px;
}

header span {
  color: var(--vp-c-text-subtle);
  font-size: .85rem;
  font-variant-numeric: tabular-nums;
}

.close {
  display: grid;
  place-items: center;
  margin: -4px -6px -4px auto;
  width: 44px;
  height: 44px;
  border-radius: 50%;
  color: inherit;
  background: none;
  border: none;
  &:hover { background: var(--vp-c-bg-soft); }
}

p {
  margin: 10px 0 18px;
  color: var(--vp-c-text-mute);
  font-size: .95rem;
  line-height: 1.65;
  strong { display: block; color: var(--vp-c-text); }
}

.cats {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
}

.cat {
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 16px;
  border-radius: 15px;
  border: 1px solid var(--vp-c-border);
  background: linear-gradient(135deg, color-mix(in srgb, var(--coat) 15%, var(--vp-c-bg-elv)), var(--vp-c-bg-elv) 88%);
  color: var(--vp-c-text);
  text-align: left;
  font-size: .9rem;
  line-height: 1.6;
  &:disabled { opacity: 1; cursor: default; }
  &:enabled:hover { border-color: var(--vp-c-accent); }
  &.odd {
    border-color: var(--vp-c-accent);
    box-shadow: inset 0 0 0 1px var(--vp-c-accent);
    background: var(--vp-c-accent-soft);
    small { color: var(--vp-c-accent); font-weight: 700; }
  }
  @media (prefers-reduced-motion: no-preference) and (hover: hover) {
    transition: border-color .18s, transform .18s;
    &:enabled:hover { transform: translateY(-2px); }
  }
}

.name {
  width: 100%;
  flex-wrap: wrap;
  font-size: 1rem;
  gap: 6px;
  small { margin-left: auto; color: var(--vp-c-text-mute); }
}

footer {
  justify-content: space-between;
  min-height: 44px;
  margin-top: 16px;
  a.text-link { color: var(--vp-c-accent); }
}

@media (max-width: 480px) {
  .cats { gap: 9px; }
  .cat { padding: 12px 10px; gap: 8px; }
  .name {
    font-size: .875rem;
    gap: 4px;
    svg { width: 45px; height: 36px; }
  }
  p { font-size: .875rem; margin: 8px 0 14px; }
}
</style>

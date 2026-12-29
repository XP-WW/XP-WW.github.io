<script setup>
import { computed, onMounted, ref } from 'vue'
import { RouteLink } from 'vuepress/client'
import { MainLayout, SkipLink } from 'vuepress-theme-hope/client'
import { useArticles } from 'vuepress-theme-hope/blog'
import ArticleCard from './ArticleCard.vue'
import SiteIcon from './SiteIcon.vue'
import { getPosition } from './readingPosition.js'
import { useBookmarks } from './useBookmarks.js'

const articles = useArticles()
const { saved, toggle, warning } = useBookmarks()
const unfinished = ref(new Set())
const selected = ref('全部文章')
const lists = computed(() => ({
  全部文章: articles.value.items,
  继续阅读: articles.value.items.filter(item => unfinished.value.has(item.path)),
  我的收藏: articles.value.items.filter(item => saved.value.has(item.path)),
}))
const visible = computed(() => lists.value[selected.value])

onMounted(() => {
  for (const item of articles.value.items) {
    if (getPosition(item.path)) unfinished.value.add(item.path)
  }
})
</script>

<template>
  <SkipLink />
  <MainLayout no-sidebar no-toc>
    <main id="main-content" class="showcase shelf">
      <header class="page-heading">
        <h1>文章</h1>
        <nav aria-label="文章导航">
          <template v-if="articles.items.length">
            <RouteLink class="text-link" to="/category/">分类</RouteLink>
            <RouteLink class="text-link" to="/tag/">标签</RouteLink>
            <RouteLink class="text-link" to="/timeline/">时间轴</RouteLink>
          </template>
          <a class="text-link" href="/rss.xml" target="_blank" rel="noopener"><SiteIcon name="rss" :size="16" />RSS</a>
        </nav>
      </header>
      <div v-if="articles.items.length" class="filters" role="group" aria-label="文章筛选">
        <button v-for="(items, name) in lists" :key="name" type="button"
          :aria-pressed="selected === name" @click="selected = name">{{ name }} <span>{{ items.length }}</span></button>
      </div>
      <p v-if="warning" role="status">{{ warning }}</p>
      <div v-if="visible.length" class="entries">
        <article v-for="item in visible" :key="item.path">
          <ArticleCard :article="item" detailed />
          <button type="button" class="save" :aria-label="'收藏文章，' + item.info.title"
            :title="saved.has(item.path) ? '取消收藏' : '收藏到当前浏览器'"
            :aria-pressed="saved.has(item.path)" @click="toggle(item.path)">
            <SiteIcon name="bookmark" :size="19" />
          </button>
        </article>
      </div>
      <div v-else-if="!articles.items.length" class="panel empty">
        <SiteIcon name="article" :size="30" />
        <p>暂时还没有发布文章。</p>
        <div class="actions">
          <RouteLink class="site-button primary" to="/lab.html"><SiteIcon name="code" />去湖畔实验室</RouteLink>
          <RouteLink class="site-button" to="/updates.html">查看近期动态<SiteIcon name="arrow" :size="16" /></RouteLink>
        </div>
      </div>
      <div v-else class="panel empty">
        <SiteIcon :name="selected === '继续阅读' ? 'article' : 'bookmark'" :size="28" />
        <p role="status">{{ selected === '继续阅读' ? '暂时没有读到一半的文章。' : '还没有收藏。点封面右上角的书签，把文章留在这台设备上。' }}</p>
        <button type="button" class="site-button" @click="selected = '全部文章'">浏览全部文章</button>
      </div>
      <p v-if="articles.items.length" class="local-note">阅读进度和收藏仅保存在当前浏览器。<RouteLink to="/star/">查看站长星标</RouteLink></p>
    </main>
  </MainLayout>
</template>

<style scoped lang="scss">
.shelf { max-width: 1216px; }
.shelf .page-heading, nav, .filters, .filters button { display: flex; align-items: center; }
.shelf .page-heading { justify-content: space-between; gap: 14px; flex-wrap: wrap; margin-bottom: 22px; }
.shelf .page-heading nav { gap: clamp(12px, 2vw, 24px); .text-link { min-height: 40px; margin: 0; } }
.filters {
  gap: 8px;
  margin-bottom: 22px;
  flex-wrap: wrap;
  button {
    gap: 8px;
    min-height: 42px;
    padding: 0 14px;
    font-size: .94rem;
    font-weight: 560;
    color: var(--vp-c-text-mute);
    background: transparent;
    border: 0;
    border-radius: 11px;
    cursor: pointer;
    &:hover { color: var(--vp-c-accent); }
    &[aria-pressed=true] { background: var(--vp-c-accent-bg); color: var(--vp-c-accent-text); }
  }
  span { font-size: .83em; font-variant-numeric: tabular-nums; }
}
.entries {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--card-gap);
}
article { position: relative; }
.save {
  position: absolute;
  top: 12px;
  right: 12px;
  display: grid;
  place-items: center;
  width: 42px;
  height: 42px;
  background: #0c1636ad;
  color: #fff;
  cursor: pointer;
  border: 1px solid #fff5;
  border-radius: 50%;
  &:hover { background: #122143; }
  &[aria-pressed=true] { color: #ffda73; svg { fill: currentColor; } }
  &:focus-visible { outline: 3px solid white; outline-offset: 2px; }
}
.empty {
  .actions { justify-content: center; }
  display: grid;
  justify-items: center;
  padding: 54px 18px;
  color: var(--vp-c-text-mute);
  text-align: center;
}
.local-note { color: var(--vp-c-text-subtle); font-size: .85rem; margin-top: 24px; }
@media (max-width: 740px) {
  .entries { grid-template-columns: minmax(0, 1fr); }
  .shelf .page-heading { margin-bottom: 16px; }
  .filters {
    gap: 4px;
    margin-bottom: 16px;
    button { font-size: .85rem; padding: 0 8px; gap: 5px; }
  }
}
@media (max-width: 355px) {
  .filters button { padding: 0 6px; }
  .shelf .page-heading { gap: 6px; }
  .page-heading nav a { font-size: .8rem; }
}
</style>

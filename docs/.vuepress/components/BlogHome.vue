<script setup>
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { letterPrefix, loadNotes, localDay } from './cabin.js'
import { RouteLink } from 'vuepress/client'
import { useArticles } from 'vuepress-theme-hope/blog'
import ArticleCard from './ArticleCard.vue'
import LakeWelcome from './LakeWelcome.vue'
import MyProjects from './MyProjects.vue'
import ToolBox from './ToolBox.vue'
import Updates from './Updates.vue'
import DevLinks from './DevLinks.vue'
import SiteIcon from './SiteIcon.vue'

const articles = useArticles()
const projects = ref(null)
const due = ref(0)

function checkMail(event) {
  if (event?.key && !event.key.startsWith(letterPrefix)) return
  const today = localDay()
  try {
    due.value = loadNotes(localStorage, letterPrefix).filter(letter => !letter.read && letter.delivery <= today).length
  } catch { due.value = 0 }
}
onMounted(() => {
  checkMail()
  window.addEventListener('storage', checkMail)
  document.addEventListener('visibilitychange', checkMail)
})
onBeforeUnmount(() => {
  window.removeEventListener('storage', checkMail)
  document.removeEventListener('visibilitychange', checkMail)
})
</script>

<template>
  <div class="home">
    <LakeWelcome @play="projects.playSpy()" />
    <nav class="explore" aria-label="湖畔探索">
      <RouteLink to="/lab.html">
        <SiteIcon name="code" :size="22" />
        <span>湖畔实验室<small>写代码，做一张像素壁纸</small></span>
        <SiteIcon name="chevron" :size="18" />
      </RouteLink>
      <RouteLink to="/footprints.html">
        <SiteIcon name="pin" :size="22" />
        <span>足迹故事<small>选一座城，写一张明信片</small></span>
        <SiteIcon name="chevron" :size="18" />
      </RouteLink>
      <RouteLink to="/year.html">
        <SiteIcon name="activity" :size="22" />
        <span>年度报告<small>回顾这一年的代码与作品</small></span>
        <SiteIcon name="chevron" :size="18" />
      </RouteLink>
      <RouteLink :to="due ? '/cabin.html?view=mail' : '/cabin.html'">
        <SiteIcon :name="due ? 'mail' : 'star'" :size="22" />
        <span>{{ due ? due + ' 封信待拆' : '湖畔小屋' }}<small>星光留言、时光邮局与成就</small></span>
        <SiteIcon name="chevron" :size="18" />
      </RouteLink>
    </nav>

    <section v-if="articles.items.length">
      <div class="section-head">
        <h2 class="section-title"><SiteIcon name="article" :size="25" />近期文章</h2>
        <RouteLink class="text-link" to="/article/">全部文章 <SiteIcon name="arrow" :size="16" /></RouteLink>
      </div>
      <div class="latest">
        <ArticleCard v-for="item in articles.items.slice(0, 2)" :key="item.path" :article="item" />
      </div>
    </section>

    <div class="overview">
      <div>
        <section>
          <div class="section-head">
            <h2 class="section-title"><SiteIcon name="projects" :size="25" />精选项目</h2>
            <RouteLink class="text-link" to="/projects.html">全部项目 <SiteIcon name="arrow" :size="16" /></RouteLink>
          </div>
          <MyProjects ref="projects" featured />
        </section>

        <section>
          <div class="section-head">
            <h2 class="section-title"><SiteIcon name="tools" :size="25" />常用工具</h2>
            <RouteLink class="text-link" to="/tools.html">全部工具 <SiteIcon name="arrow" :size="16" /></RouteLink>
          </div>
          <ToolBox featured />
        </section>
      </div>
      <Updates featured />
    </div>

    <section>
      <div class="section-head">
        <h2 class="section-title"><SiteIcon name="compass" :size="25" />开发导航</h2>
        <RouteLink class="text-link" to="/links.html">全部资源 <SiteIcon name="arrow" :size="16" /></RouteLink>
      </div>
      <DevLinks featured />
    </section>
  </div>
</template>

<style scoped lang="scss">
.explore {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: var(--card-gap);
  margin-top: var(--card-gap);
  a {
    display: flex;
    align-items: center;
    padding: 16px clamp(14px, 1.6vw, 24px);
    gap: clamp(10px, 1.2vw, 20px);
    color: inherit;
    background: var(--vp-c-bg-soft);
    border-radius: 16px;
    font-weight: 620;
    transition: background .2s;
    &:hover, &:focus-visible { background: var(--vp-c-accent-soft); color: var(--vp-c-accent); }
    svg:first-child { color: var(--vp-c-accent); }
    svg:last-child { margin-left: auto; color: var(--vp-c-text-subtle); }
    small { display: block; font-weight: 450; margin-top: 4px; color: var(--vp-c-text-mute); }
  }
  @media (max-width: 1290px) {
    a { padding-inline: 14px; gap: 10px; }
    a svg:last-child { display: none; }
    a small { font-size: .79rem; }
  }
  @media (max-width: 1090px) {
    gap: 8px;
    a { padding: 13px 4px; gap: 7px; justify-content: center; border-radius: 12px; }
    a small, a svg:last-child { display: none; }
  }
  @media (max-width: 600px) {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    a { font-size: .86rem; }
  }
}
.overview {
  display: grid;
  grid-template-columns: minmax(0, 1fr);

  @media (min-width: 1250px) {
    grid-template-columns: minmax(0, 1fr) max(302px, 25%);
    gap: var(--column-gap);
  }
}

.latest {
  display: grid;
  gap: var(--card-gap);
  @media (min-width: 880px) { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  > :only-child { grid-column: 1 / -1; }
}
</style>

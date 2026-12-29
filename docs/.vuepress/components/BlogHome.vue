<script setup>
import { ref } from 'vue'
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
</script>

<template>
  <div class="home">
    <LakeWelcome @play="projects.playSpy()" />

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

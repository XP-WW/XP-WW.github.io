<script setup>
import { MainLayout, SkipLink } from 'vuepress-theme-hope/client'
import { Content, RouteLink, usePageData } from 'vuepress/client'
import SiteIcon from './SiteIcon.vue'

const page = usePageData()
</script>

<template>
  <SkipLink />
  <MainLayout no-sidebar no-toc>
    <main id="main-content" class="showcase">
      <header v-if="page.path.startsWith('/tools/')" class="page-heading">
        <RouteLink class="text-link" to="/tools.html">
          <SiteIcon name="back" :size="16" /> 返回工具箱
        </RouteLink>
        <h1>{{ page.title }}</h1>
        <p>{{ page.frontmatter.description }}</p>
      </header>
      <Content :key="page.path" />
    </main>
  </MainLayout>
</template>

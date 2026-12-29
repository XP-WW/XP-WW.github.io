---
title: 数字足迹
description: 点击旅行地图上点亮的市州，看看我去过的地方，再翻翻 GitHub 贡献热力图和个人项目的发布时间线。
layout: Showcase
article: false
---

<script setup>
import TravelMap from '@source/.vuepress/components/TravelMap.vue'
import GitHubActivity from '@source/.vuepress/components/GitHubActivity.vue'
import ProjectTimeline from '@source/.vuepress/components/ProjectTimeline.vue'
import { RouteLink } from 'vuepress/client'
</script>

<div class="footprints">
  <header class="page-heading">
    <h1>数字足迹</h1>
    <p>去过的城市、写代码的日子，还有我把项目交到大家手里的时刻。<RouteLink to="/year.html">查看年度报告 →</RouteLink></p>
  </header>
  <TravelMap />
  <GitHubActivity />
  <ProjectTimeline />
</div>

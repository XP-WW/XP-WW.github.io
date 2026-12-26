<script setup>
import { RouteLink } from 'vuepress/client'
import { useArticles } from 'vuepress-theme-hope/blog'
import MyProjects from './MyProjects.vue'
import ToolBox from './ToolBox.vue'
import Updates from './Updates.vue'
import DevLinks from './DevLinks.vue'
import SiteIcon from './SiteIcon.vue'

const articles = useArticles()
</script>

<template>
  <div class="home">
    <header class="welcome">
      <div class="welcome-copy">
        <h1>你好，我是<span>苏禾</span><span aria-hidden="true" class="wave">👋</span></h1>
        <p>一名来自成都的全栈开发者。<br />分享我的项目、实用工具和开发心得。</p>
        <div class="actions">
          <RouteLink class="site-button primary" to="/intro.html">
            关于我 <SiteIcon name="arrow" :size="18" />
          </RouteLink>
          <a class="site-button" href="https://github.com/XP-WW" target="_blank" rel="noopener noreferrer">
            <SiteIcon name="github" :size="18" /> GitHub
          </a>
        </div>
      </div>
    </header>

    <section v-if="articles.items.length">
      <div class="section-head">
        <h2 class="section-title"><SiteIcon name="article" :size="25" />近期文章</h2>
        <RouteLink class="text-link" to="/article/">全部文章 <SiteIcon name="arrow" :size="16" /></RouteLink>
      </div>
      <div class="panel">
        <RouteLink v-for="item in articles.items.slice(0, 3)" :key="item.path" class="post" :to="item.path">
          {{ item.info.title }} <SiteIcon name="arrow" :size="17" />
        </RouteLink>
      </div>
    </section>

    <div class="overview">
      <div>
        <section>
          <div class="section-head">
            <h2 class="section-title"><SiteIcon name="projects" :size="25" />精选项目</h2>
            <RouteLink class="text-link" to="/projects.html">全部项目 <SiteIcon name="arrow" :size="16" /></RouteLink>
          </div>
          <MyProjects featured />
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

.welcome {
  isolation: isolate;
  position: relative;
  overflow: hidden;
  display: flex;
  align-items: center;
  min-height: clamp(320px, 25.5vw, 406px);
  border-radius: 22px;
  background: #e3f4ff;
  --mist: #e8f6ff;

  &::before, &::after {
    position: absolute;
    content: '';
    inset: 0;
    z-index: -1;
  }
  &::before {
    background: var(--scenery) right 55% / cover no-repeat;
  }
  &::after {
    background: linear-gradient(90deg, var(--mist), transparent 55%);
  }
}

.welcome-copy {
  padding: 40px 5.2%;
  color: #112544;

  h1 {
    font-size: clamp(2.5rem, 4.1vw, 3.85rem);
    letter-spacing: -.035em;
    color: inherit;
  }

  h1 span:first-child {
    color: var(--vp-c-accent);
  }

  .wave {
    display: inline-block;
    margin-left: .32em;
    font-size: .81em;
    vertical-align: .06em;
    transform-origin: 75% 80%;
    animation: greet 1s ease-in-out;
  }

  p {
    color: #37516e;
    margin: 18px 0 28px;
    font-size: clamp(1rem, 1.3vw, 1.2rem);
    line-height: 1.85;
    font-weight: 450;
  }
}

@keyframes greet {
  20%, 60% { transform: rotate(16deg); }
  40%, 80% { transform: rotate(-7deg); }
}

.post {
  display: flex;
  align-items: center;
  gap: 14px;
  overflow-wrap: anywhere;
  justify-content: space-between;
  padding: 18px 24px;
  color: var(--vp-c-text);
  &:hover { color: var(--vp-c-accent); }
  & + & { border-top: 1px solid var(--vp-c-border); }
}

[data-theme='dark'] .welcome {
  --mist: #071535;
  background: var(--mist);
  .welcome-copy { color: #fff; }
  p { color: #e0eaff; }
}

@media (min-width: 720px) and (max-width: 1040px) {
  .welcome::after {
    background: linear-gradient(90deg, var(--mist) 20%, color-mix(in srgb, var(--mist) 85%, transparent) 44%, transparent 74%);
  }
}

@media (max-width: 719px) {
  .welcome {
    display: block;
    min-height: 0;
    padding-bottom: clamp(148px, 46vw, 220px);
    border-radius: 17px;
    background: var(--mist);

    &::after {
      background: linear-gradient(180deg, var(--mist) 48%, transparent 72%);
    }
  }

  .welcome::before {
    inset: auto 0 0;
    height: 57%;
    background-position: 90% bottom;
  }

  .welcome-copy {
    padding: 28px 22px 0;
    h1 { font-size: clamp(1.7rem, 7.85vw, 2.6rem); }
    p { margin: 12px 0 18px; font-size: clamp(.85rem, 3.5vw, 1rem); }
  }
}
</style>

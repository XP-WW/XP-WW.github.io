<script setup>
import { RouteLink, useFrontmatter } from 'vuepress/client'
import SiteIcon from './SiteIcon.vue'

const frontmatter = useFrontmatter()
const skills = [
  { title: '前端', list: ['Vue', 'React', 'TypeScript', 'Vite'] },
  { title: '后端', list: ['Node.js', 'Java', 'Go'] },
  { title: '数据库', list: ['MySQL', 'PostgreSQL', 'Redis', 'MongoDB'] },
  { title: '运维', list: ['Docker', 'Nginx', 'CI/CD'] },
]
</script>

<template>
  <div class="about">
    <aside class="profile panel">
      <div class="cover"></div>
      <img class="avatar" src="/logo.png" alt="苏禾的头像" width="112" height="112" />
      <strong>苏禾</strong>
      <span class="location"><SiteIcon name="pin" :size="17" />中国 · 成都</span>
      <p>{{ frontmatter.tagline }}</p>
      <a class="site-button" href="https://github.com/XP-WW" target="_blank" rel="noopener noreferrer">
        <SiteIcon name="github" :size="18" /> XP-WW <SiteIcon name="external" :size="16" />
      </a>
    </aside>

    <div class="bio panel">
      <section>
        <h1>关于我</h1>
        <slot />
        <nav aria-label="站内链接">
          <RouteLink class="text-link" to="/projects.html">我的项目 <SiteIcon name="arrow" :size="16" /></RouteLink>
          <RouteLink class="text-link" to="/tools.html">常用工具 <SiteIcon name="arrow" :size="16" /></RouteLink>
          <RouteLink class="text-link" to="/footprints.html">数字足迹 <SiteIcon name="arrow" :size="16" /></RouteLink>
        </nav>
      </section>
      <section>
        <div class="section-head">
          <h2 class="section-title"><SiteIcon name="code" :size="23" />技术栈</h2>
          <RouteLink class="text-link" to="/links.html">开发文档 <SiteIcon name="arrow" :size="16" /></RouteLink>
        </div>
        <dl>
          <div v-for="row in skills" :key="row.title">
            <dt>{{ row.title }}</dt>
            <dd><span v-for="skill in row.list" :key="skill">{{ skill }}</span></dd>
          </div>
        </dl>
      </section>
      <section>
        <h2 class="section-title"><SiteIcon name="article" :size="22" />关于这个博客</h2>
        <p>我希望这里的文章能把问题讲明白，让碰到同样问题的人少走一点弯路。</p>
        <p>本站使用 <a href="https://vuepress.vuejs.press/" target="_blank" rel="noopener noreferrer">VuePress 2</a> 和
          <a href="https://theme-hope.vuejs.press/" target="_blank" rel="noopener noreferrer">vuepress-theme-hope</a> 搭建，通过 GitHub Actions 自动发布到 GitHub Pages。</p>
        <a class="text-link" href="https://github.com/XP-WW/XP-WW.github.io" target="_blank" rel="noopener noreferrer">
          <SiteIcon name="github" :size="16" /> 博客源码 <SiteIcon name="external" :size="15" />
        </a>
      </section>
    </div>
  </div>
</template>

<style scoped lang="scss">
.about {
  display: grid;
  grid-template-columns: 31% minmax(0, 1fr);
  align-items: start;
  gap: var(--column-gap);
}

.profile {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding-bottom: 30px;
  overflow: hidden;
  text-align: center;
  color: var(--vp-c-text-subtle);

  .cover {
    width: 100%;
    height: clamp(168px, 12vw, 212px);
    background: var(--scenery) right / cover;
  }

  .avatar {
    margin-top: -56px;
    border-radius: 50%;
    border: 5px solid var(--vp-c-bg-elv);
  }

  strong {
    color: var(--vp-c-text);
    margin-top: 10px;
    font-size: 1.6rem;
  }

  .location {
    display: flex;
    margin-top: 10px;
    align-items: center;
    gap: 5px;
    font-size: .9rem;
  }

  p {
    font-size: .88rem;
    margin: 20px 26px;
    max-width: 15em;
    line-height: 1.85;
    text-wrap: balance;
  }
}

.bio {
  padding: clamp(24px, 3.4vw, 56px);

  h1 { font-size: 2rem; }
  h2 { font-size: 1.3rem; }

  :deep(p) {
    max-width: 50em;
    color: var(--vp-c-text-mute);
    margin: 12px 0;
    line-height: 1.9;
  }

  nav { display: flex; gap: 26px; }
  .text-link { margin-top: 6px; color: var(--vp-c-accent); }
  .section-head, .section-head .text-link { margin: 0; }
  a:hover { text-decoration: underline; }
  section + section {
    border-top: 1px solid var(--vp-c-border);
    margin-top: 28px;
    padding-top: 26px;
  }
}

dl {
  margin: 18px 0 0;
  div { display: flex; align-items: baseline; }
  div + div { margin-top: 12px; }
}

dt {
  min-width: 5em;
  font-size: .92rem;
  font-weight: 550;
  color: var(--vp-c-text-mute);
}

dd {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin: 0;
  span {
    background: var(--vp-c-bg-soft);
    font-size: .85rem;
    font-weight: 500;
    padding: 6px 11px;
    border-radius: 7px;
  }
}

@media (max-width: 780px) {
  .about { grid-template-columns: minmax(0, 1fr); }
  .profile .cover { height: 145px; }
  .avatar { width: 96px; height: 96px; }
  .profile { padding-bottom: 22px; }
  .profile p { margin-block: 12px; }
  .bio { padding: 22px 19px; }
  .bio h1 { font-size: 1.55rem; }
  .bio :deep(p) { font-size: .95rem; }
  dt { min-width: 4em; }
  dd { gap: 6px; }
}
</style>

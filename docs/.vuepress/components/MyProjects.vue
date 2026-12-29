<script setup>
import { ref } from 'vue'
import SpyDemo from './SpyDemo.vue'
import SiteIcon from './SiteIcon.vue'

defineProps({ featured: Boolean })

// repo 指向公开发行仓库。首页展示列表前三项。
const projects = [
  {
    name: 'MiseDesk',
    summary: '用中文界面管理 mise，按项目切换 Node.js、Java 等工具的版本。',
    details: '用中文桌面界面管理 mise，安装 Node.js、Java、Python 等开发工具，按项目切换版本。支持导入已有环境和诊断配置问题。',
    tags: ['开发工具', '桌面应用', '跨平台'],
    link: 'https://mise.xpww.cn/',
    repo: 'https://github.com/XP-WW/mise-desk',
    icon: '/projects/misedesk.svg',
    preview: '/projects/mise-preview.webp',
    thumbnail: '/projects/mise-thumb.webp',
    alt: 'MiseDesk 的环境总览和本地工具列表',
    tint: '#8d95ff',
  },
  {
    name: '谁是卧底',
    demo: true,
    summary: '4–12 人面对面玩，手机连上同一 Wi‑Fi，扫码就能领词。',
    details: '电脑开房，手机连上同一 Wi-Fi 扫码加入。4–12 人面对面描述、投票，系统负责私密发词和判胜，掉线也能重新加入。',
    tags: ['聚会游戏', '局域网', 'Web'],
    link: 'https://spy.xpww.cn/',
    repo: 'https://github.com/XP-WW/spy',
    icon: '/projects/spy.png',
    preview: '/projects/spy-preview.webp',
    thumbnail: '/projects/spy-thumb.webp',
    alt: '谁是卧底的创建房间和角色选择界面',
    tint: '#ffc642',
  },
  {
    name: '心动游乐场',
    summary: '12 款像素风双人小游戏，两个人用一台电脑，离线也能玩。',
    details: 'Heartcade 收录了 12 款像素风双人小游戏。两个人共用一台电脑，轮流画画猜词，或一起控制两只猫接星星。无需注册，离线也能玩。',
    tags: ['双人同屏', '像素风', '桌面应用'],
    link: 'https://heartcade.xpww.cn/',
    repo: 'https://github.com/XP-WW/heartcade-releases',
    icon: '/projects/heartcade.png',
    preview: '/projects/heartcade-preview.webp',
    thumbnail: '/projects/heartcade-thumb.webp',
    alt: '心动游乐场的游戏大厅、星夜心语推荐和双人游戏列表',
    tint: '#f78ab9',
  },
]

const previewDialog = ref(null)
const active = ref(null)
const demo = ref(null)

function playSpy() {
  demo.value.open()
}

defineExpose({ playSpy })

function preview(project) {
  active.value = project
  previewDialog.value.showModal()
}
</script>

<template>
  <div>
    <header v-if="!featured" class="page-heading">
      <h1>我的项目</h1>
      <p>给自己写开发工具，也做能和朋友一起玩的游戏。</p>
    </header>
    <div class="projects" :class="{ featured }">
      <article
        v-for="(project, index) in featured ? projects.slice(0, 3) : projects"
        :key="project.name"
        class="project panel"
        :style="{ '--tint': project.tint }"
      >
        <button v-if="!featured" type="button" class="preview" :aria-label="'放大查看' + project.name + '截图'" @click="preview(project)">
          <img :src="project.preview" :alt="project.alt" :loading="index ? 'lazy' : 'eager'" decoding="async" />
          <SiteIcon name="zoom" />
        </button>
        <div class="project-info">
          <component :is="featured ? 'h3' : 'h2'" class="project-name">
            <img class="project-logo" :src="project.icon" alt="" width="42" height="42"
              :loading="featured || index ? 'lazy' : 'eager'" decoding="async" fetchpriority="low" />
            <a :href="project.link" target="_blank" rel="noopener noreferrer">
              {{ project.name }} <SiteIcon name="external" :size="17" />
            </a>
          </component>
          <p>{{ featured ? project.summary : project.details }}</p>
          <div class="tags">
            <button v-if="project.demo" type="button" class="try-demo" aria-haspopup="dialog" @click="playSpy">
              <SiteIcon name="play" :size="14" />试玩一局
            </button>
            <template v-if="!featured || !project.demo">
              <span v-for="tag in project.tags" :key="tag">{{ tag }}</span>
            </template>
          </div>
          <div v-if="!featured" class="actions">
            <a class="site-button primary" :href="project.link" target="_blank" rel="noopener noreferrer">
              项目官网 <SiteIcon name="external" :size="16" />
            </a>
            <a class="site-button" :href="project.repo" target="_blank" rel="noopener noreferrer">
              <SiteIcon name="github" :size="17" /> GitHub
            </a>
          </div>
        </div>
        <img v-if="featured" class="thumbnail" :src="project.thumbnail || project.preview" alt=""
          loading="lazy" decoding="async" fetchpriority="low" />
      </article>
    </div>
    <dialog v-if="!featured" ref="previewDialog" class="preview-dialog" :aria-label="active?.alt" @click.self="previewDialog.close()">
      <img v-if="active" :src="active.preview" :alt="active.alt" />
      <button type="button" autofocus aria-label="关闭大图" @click="previewDialog.close()">
        <SiteIcon name="close" />
      </button>
    </dialog>
    <SpyDemo ref="demo" />
  </div>
</template>

<style scoped lang="scss">
.projects {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: var(--card-gap);
}

.project {
  position: relative;
  overflow: hidden;
  --wash: color-mix(in srgb, var(--tint) 22%, var(--vp-c-bg-elv));
  display: flex;
  flex-direction: column;
}

.project-info {
  display: flex;
  flex-direction: column;
  flex: 1;
  align-items: flex-start;
  padding: 26px;
  gap: 16px;

  p {
    margin: 0;
    color: var(--vp-c-text-mute);
    font-size: .96rem;
    line-height: 1.8;
  }

  .actions {
    margin-top: 8px;
  }
}

.project-name {
  display: flex;
  align-items: center;
  gap: 12px;

  a {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    color: inherit;
    font-weight: inherit;
    &:hover { color: var(--vp-c-accent); }
  }

  svg { color: var(--vp-c-text-subtle); }
}

.project-logo {
  border-radius: 11px;
  &[src$=".svg"] {
    padding: 5px;
    background: #eeefff;
  }
}

.tags {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  margin-top: auto;
  gap: 7px;

  span {
    background: var(--vp-c-bg-soft);
    color: var(--vp-c-text-subtle);
    padding: 4px 9px;
    font-size: .77rem;
    line-height: 1.4;
    border-radius: 6px;
  }
}

.preview {
  display: grid;
  position: relative;
  place-items: center;
  padding: 5%;
  border: 0;
  background: linear-gradient(125deg, var(--wash), color-mix(in srgb, var(--tint) 42%, var(--vp-c-bg-elv)));
  cursor: zoom-in;
  overflow: hidden;

  img {
    display: block;
    max-width: 94%;
    height: clamp(200px, 21vw, 350px);
    object-fit: contain;
    border-radius: 8px;
    box-shadow: 0 6px 18px rgb(20 37 68 / 12%);
    transition: transform .25s;
  }
  &:hover img { transform: scale(1.035); }
  &:focus-visible { outline-offset: -4px; }

  svg {
    position: absolute;
    bottom: 14px;
    right: 14px;
    box-sizing: content-box;
    padding: 8px;
    border-radius: 50%;
    background: var(--vp-c-bg-elv);
    color: var(--vp-c-text);
    box-shadow: var(--panel-shadow);
  }
}

.featured {
  grid-auto-rows: 1fr;

  .project {
    container: featured-project / inline-size;
    background: linear-gradient(104deg, var(--vp-c-bg-elv) 42%, var(--wash));
    transition: box-shadow .2s, transform .2s, border-color .2s;

    &:hover, &:focus-within {
      border-color: color-mix(in srgb, var(--tint) 62%, var(--vp-c-border));
      transform: translateY(-3px);
      box-shadow: 0 7px 19px rgb(31 53 97 / 8%);
    }
  }

  .project-info {
    width: 60%;
    padding: 24px 0 24px 25px;
    gap: 13px;

    p {
      font-size: .93rem;
      line-height: 1.7;
      text-wrap: balance;
    }
  }

  .project-name {
    font-size: 1.32rem;
    a::after {
      content: '';
      position: absolute;
      inset: 0;
      z-index: 1;
    }
  }
}

.try-demo {
  position: relative;
  z-index: 2;
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 7px 10px;
  border: 0;
  border-radius: 7px;
  color: #593609;
  background: #ffda78;
  cursor: pointer;
  font-size: .82rem;
  font-weight: 600;
  &:hover { background: #ffc642; }
}

.thumbnail {
  position: absolute;
  width: 51%;
  left: 65%;
  top: 20%;
  border-radius: 9px;
  transform: rotate(-6deg);
  box-shadow: 0 5px 22px rgb(40 50 86 / 15%);
}

.preview-dialog {
  position: fixed;
  max-width: 96vw;
  padding: 0;
  border: none;
  background: transparent;
  &::backdrop { background: rgb(10 18 34 / 78%); }
  img { display: block; max-width: 94vw; max-height: 86vh; border-radius: 10px; }
  button {
    position: fixed;
    top: 12px;
    right: 16px;
    display: grid;
    place-items: center;
    width: 40px;
    height: 40px;
    border-radius: 50%;
    color: white;
    background: #283750;
    cursor: pointer;
    border: 1px solid #ffffff55;
  }
}

@media (min-width: 1100px) {
  .projects:not(.featured) {
    .preview img { height: min(15vw, 255px); }
    .project-info { padding: clamp(18px, 1.65vw, 26px); }
  }
}

@media (min-width: 780px) and (max-width: 1099px) {
  .projects:not(.featured) {
    grid-template-columns: minmax(0, 1fr);
    .project { flex-direction: row; }
    .preview { width: 43%; padding: 3%; }
    .preview img { width: 100%; height: auto; max-width: 100%; }
  }
}

@media (max-width: 900px) {
  .projects { grid-template-columns: minmax(0, 1fr); }
  .project-info { padding: 22px; }
  .preview img { width: 84%; height: auto; }
  .thumbnail { width: 44%; }
}

@media (max-width: 560px) {
  .project-info { padding: 18px; }
  .project-logo { width: 36px; height: 36px; }
  .tags { gap: 5px; }
  .tags span { padding: 3px 6px; font-size: .7rem; }
}

@container featured-project (max-width: 400px) {
  .featured .project-info {
    width: 69%;
    padding: 18px 0 18px 16px;
    gap: 10px;
    p { font-size: .85rem; }
  }
  .featured .project-name { font-size: 1.1rem; gap: 8px; }
  .project-logo { width: 36px; height: 36px; }
  .thumbnail { width: 65%; left: 74%; top: 24%; }
  .tags { gap: 5px; }
  .tags span { padding: 3px 6px; font-size: .7rem; }
}

@container featured-project (max-width: 295px) {
  .featured .project-info { width: 73%; padding-left: 13px; }
  .featured .project-name { font-size: 1.03rem; }
  .tags { gap: 4px; }
  .tags span { padding-inline: 4px; }
  .thumbnail { left: 78%; width: 76%; }
}
</style>

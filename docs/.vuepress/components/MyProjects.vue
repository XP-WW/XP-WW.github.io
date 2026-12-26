<script setup>
import { ref } from 'vue'
import SiteIcon from './SiteIcon.vue'

defineProps({ featured: Boolean })

// 两个 GitHub 仓库用于发布版本与文档。首页展示列表前两项。
const projects = [
  {
    name: 'MiseDesk',
    summary: '用中文桌面界面管理 mise，按项目切换 Node.js、Java 等工具的版本。',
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
    summary: '4–12 人面对面玩的聚会游戏。手机连上同一 Wi-Fi，扫码就能领词。',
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
]

const previewDialog = ref(null)
const active = ref(null)

function preview(project) {
  active.value = project
  previewDialog.value.showModal()
}
</script>

<template>
  <div>
    <header v-if="!featured" class="page-heading">
      <h1>我的项目</h1>
      <p>给自己写开发工具，也给朋友们做聚会游戏。</p>
    </header>
    <div class="projects" :class="{ featured }">
      <article
        v-for="project in featured ? projects.slice(0, 2) : projects"
        :key="project.name"
        class="project panel"
        :style="{ '--tint': project.tint }"
      >
        <button v-if="!featured" type="button" class="preview" :aria-label="'放大查看' + project.name + '截图'" @click="preview(project)">
          <img :src="project.preview" :alt="project.alt" />
          <SiteIcon name="zoom" />
        </button>
        <div class="project-info">
          <component :is="featured ? 'h3' : 'h2'" class="project-name">
            <img class="project-logo" :src="project.icon" alt="" width="42" height="42" />
            <a :href="project.link" target="_blank" rel="noopener noreferrer">
              {{ project.name }} <SiteIcon name="external" :size="17" />
            </a>
          </component>
          <p>{{ featured ? project.summary : project.details }}</p>
          <div class="tags">
            <span v-for="tag in project.tags" :key="tag">{{ tag }}</span>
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
        <img v-if="featured" class="thumbnail" :src="project.thumbnail || project.preview" alt="" />
      </article>
    </div>
    <dialog v-if="!featured" ref="previewDialog" :aria-label="active?.alt" @click.self="previewDialog.close()">
      <img v-if="active" :src="active.preview" :alt="active.alt" />
      <button type="button" autofocus aria-label="关闭大图" @click="previewDialog.close()">
        <SiteIcon name="close" />
      </button>
    </dialog>
  </div>
</template>

<style scoped lang="scss">
.projects {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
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
  .project {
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

.thumbnail {
  position: absolute;
  width: 51%;
  left: 65%;
  top: 20%;
  border-radius: 9px;
  transform: rotate(-6deg);
  box-shadow: 0 5px 22px rgb(40 50 86 / 15%);
}

dialog {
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

@media (max-width: 900px) {
  .projects { grid-template-columns: minmax(0, 1fr); }
  .project-info { padding: 22px; }
  .preview img { width: 84%; height: auto; }
  .thumbnail { width: 44%; }
}

@media (max-width: 560px) {
  .project-info { padding: 18px; }
  .featured .project-info {
    width: 67%;
    padding: 18px 0 18px 18px;
    gap: 10px;
    p { font-size: .85rem; }
  }
  .featured .project-name { font-size: 1.1rem; gap: 8px; }
  .project-logo { width: 36px; height: 36px; }
  .thumbnail { width: 61%; left: 72%; top: 24%; }
  .tags { gap: 5px; }
  .tags span { padding: 3px 6px; font-size: .7rem; }
}
</style>

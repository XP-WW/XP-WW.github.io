<script setup>
/**
 * 我的项目列表
 * 新增项目：在下面的 projects 数组里照格式加一个对象即可。
 *
 * 字段说明：
 * - name:  项目名称（必填）
 * - desc:  一句话介绍（必填）
 * - link:  项目主页 / 演示地址，整卡点击跳转（必填）
 * - repo:  GitHub 仓库地址，显示卡片右下角的按钮（可选）
 * - tags:  标签数组（可选）
 * - icon:  项目图标地址，放 docs/.vuepress/public/projects/ 下（可选，默认取名称首字）
 */
const projects = [
  {
    name: 'MiseDesk',
    desc: '中文桌面界面管理 mise，轻松安装和切换 Node.js、Java、Python 等开发工具版本，支持环境诊断、本机环境导入与自定义安装目录。',
    link: 'https://mise.xpww.cn/',
    repo: 'https://github.com/XP-WW/mise-desk',
    tags: ['开发工具', '桌面应用', '跨平台'],
    icon: '/projects/misedesk.svg',
  },
  {
    name: '谁是卧底',
    desc: '面对面的局域网聚会游戏：4–12 人，一台电脑启动，手机连同一 Wi-Fi 扫码加入。私密发词、轮流描述、面对面投票、自动判胜，无需联网注册。',
    link: 'https://spy.xpww.cn/',
    repo: 'https://github.com/XP-WW/spy',
    tags: ['聚会游戏', '局域网', 'Web'],
    icon: '/projects/spy.png',
  },
]

const domain = (url) => url.replace(/^https?:\/\//, '').replace(/\/$/, '')
</script>

<template>
  <div class="my-projects">
    <a
      v-for="p in projects"
      :key="p.name"
      class="project-card no-external-link-icon"
      :href="p.link"
      target="_blank"
      rel="noopener noreferrer"
    >
      <div class="project-icon" :class="{ 'project-icon-solid': !p.icon }" aria-hidden="true">
        <img v-if="p.icon" class="project-icon-img" :src="p.icon" :alt="`${p.name} 图标`" loading="lazy" />
        <template v-else>{{ p.name[0] }}</template>
      </div>

      <div class="project-body">
        <div class="project-title-row">
          <span class="project-name">{{ p.name }}</span>
          <span class="project-domain">{{ domain(p.link) }}</span>
          <span class="project-arrow" aria-hidden="true">↗</span>
        </div>

        <p class="project-desc">{{ p.desc }}</p>

        <div class="project-meta">
          <div v-if="p.tags?.length" class="project-tags">
            <span v-for="t in p.tags" :key="t" class="project-tag">{{ t }}</span>
          </div>
          <a
            v-if="p.repo"
            class="project-repo no-external-link-icon"
            :href="p.repo"
            target="_blank"
            rel="noopener noreferrer"
            @click.stop
          >
            <svg viewBox="0 0 16 16" width="14" height="14" fill="currentColor" aria-hidden="true">
              <path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27s1.36.09 2 .27c1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.01 8.01 0 0 0 16 8c0-4.42-3.58-8-8-8Z" />
            </svg>
            GitHub
          </a>
        </div>
      </div>
    </a>
  </div>
</template>

<style scoped>
.my-projects {
  display: flex;
  flex-direction: column;
  gap: 1rem;
  margin-top: 1.4rem;
}

.project-card {
  display: flex;
  gap: 1.1rem;
  padding: 1.4rem 1.5rem;
  border: 1px solid var(--vp-c-border, #e2e2e3);
  border-radius: 12px;
  background: var(--vp-c-bg-soft, #f6f6f7);
  color: inherit;
  text-decoration: none !important;
  transition:
    transform 0.2s ease,
    box-shadow 0.2s ease,
    border-color 0.2s ease;
}

.project-card:hover {
  transform: translateY(-3px);
  border-color: var(--vp-c-accent, #3eaf7c);
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.1);
}

html[data-theme='dark'] .project-card {
  background: var(--vp-c-bg-soft, #242424);
}

html[data-theme='dark'] .project-card:hover {
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.5);
}

.project-icon {
  flex-shrink: 0;
  width: 56px;
  height: 56px;
  border-radius: 14px;
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
  font-size: 1.7rem;
  font-weight: 700;
  color: #fff;
}

/* 无图标时的首字回退底色 */
.project-icon-solid {
  background: linear-gradient(135deg, #6366f1, #22d3ee);
}

.project-icon-img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.project-body {
  min-width: 0;
  flex: 1;
}

.project-title-row {
  display: flex;
  align-items: baseline;
  gap: 0.6rem;
}

.project-name {
  font-size: 1.15rem;
  font-weight: 600;
  line-height: 1.3;
}

.project-domain {
  font-size: 0.78rem;
  color: var(--vp-c-text-mute, #8a8a8e);
}

.project-arrow {
  margin-left: auto;
  flex-shrink: 0;
  color: var(--vp-c-text-mute, #8a8a8e);
  font-size: 1.05rem;
  transition: color 0.2s ease;
}

.project-card:hover .project-arrow {
  color: var(--vp-c-accent, #3eaf7c);
}

.project-desc {
  margin: 0.55rem 0 0.9rem;
  font-size: 0.92rem;
  line-height: 1.7;
  color: var(--vp-c-text-mute, #67676c);
}

.project-meta {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.8rem;
  flex-wrap: wrap;
}

.project-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 0.45rem;
}

.project-tag {
  font-size: 0.75rem;
  line-height: 1.5;
  padding: 0.08rem 0.7rem;
  border: 1px solid var(--vp-c-border, #e2e2e3);
  border-radius: 999px;
  color: var(--vp-c-text-mute, #67676c);
}

.project-repo {
  flex-shrink: 0;
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  font-size: 0.82rem;
  font-weight: 500;
  padding: 0.28rem 0.85rem;
  border: 1px solid var(--vp-c-accent, #3eaf7c);
  border-radius: 999px;
  color: var(--vp-c-accent, #3eaf7c);
  text-decoration: none !important;
  transition:
    background 0.2s ease,
    color 0.2s ease;
}

.project-repo:hover {
  background: var(--vp-c-accent, #3eaf7c);
  color: #fff;
}
</style>

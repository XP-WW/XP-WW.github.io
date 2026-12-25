<script setup>
/**
 * 我的项目列表
 * 新增项目：在下面的 projects 数组里照格式加一个对象即可。
 *
 * 字段说明：
 * - name:  项目名称（必填）
 * - desc:  一句话介绍（必填）
 * - link:  项目主页 / 演示地址，整卡点击跳转（必填）
 * - repo:  GitHub 仓库地址，显示卡片右下角的小链接（可选）
 * - tags:  标签数组（可选）
 */
const projects = [
  {
    name: 'MiseDesk',
    desc: '中文桌面界面管理 mise，轻松安装和切换 Node.js、Java、Python 等开发工具版本，支持环境诊断、本机环境导入与自定义安装目录。',
    link: 'https://mise.xpww.cn/',
    repo: 'https://github.com/XP-WW/mise-desk',
    tags: ['开发工具', '桌面应用', '跨平台'],
  },
]
</script>

<template>
  <div class="my-projects">
    <a
      v-for="p in projects"
      :key="p.name"
      class="project-card"
      :href="p.link"
      target="_blank"
      rel="noopener noreferrer"
    >
      <div class="project-head">
        <div class="project-icon" aria-hidden="true">{{ p.name[0] }}</div>
        <div class="project-title-wrap">
          <div class="project-name">{{ p.name }}</div>
          <div class="project-link">{{ p.link.replace(/^https?:\/\//, '') }}</div>
        </div>
        <span class="project-arrow" aria-hidden="true">↗</span>
      </div>
      <p class="project-desc">{{ p.desc }}</p>
      <div class="project-foot">
        <div v-if="p.tags?.length" class="project-tags">
          <span v-for="t in p.tags" :key="t" class="project-tag">{{ t }}</span>
        </div>
        <a
          v-if="p.repo"
          class="project-repo"
          :href="p.repo"
          target="_blank"
          rel="noopener noreferrer"
          @click.stop
        >GitHub</a>
      </div>
    </a>
  </div>
</template>

<style scoped>
.my-projects {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
  gap: 1rem;
  margin-top: 1.2rem;
}

.project-card {
  display: flex;
  flex-direction: column;
  padding: 1.1rem 1.2rem;
  border: 1px solid var(--vp-c-border, #e2e2e3);
  border-radius: 10px;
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
  box-shadow: 0 6px 18px rgba(0, 0, 0, 0.08);
}

html[data-theme='dark'] .project-card {
  background: var(--vp-c-bg-soft, #242424);
}

html[data-theme='dark'] .project-card:hover {
  box-shadow: 0 6px 18px rgba(0, 0, 0, 0.45);
}

.project-head {
  display: flex;
  align-items: center;
  gap: 0.75rem;
}

.project-icon {
  flex-shrink: 0;
  width: 44px;
  height: 44px;
  border-radius: 10px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 1.4rem;
  font-weight: 700;
  color: #fff;
  background: linear-gradient(135deg, #6366f1, #22d3ee);
}

.project-title-wrap {
  min-width: 0;
  flex: 1;
}

.project-name {
  font-size: 1.1rem;
  font-weight: 600;
  line-height: 1.3;
}

.project-link {
  font-size: 0.78rem;
  color: var(--vp-c-text-mute, #8a8a8e);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.project-arrow {
  flex-shrink: 0;
  color: var(--vp-c-text-mute, #8a8a8e);
  font-size: 1.1rem;
  transition: color 0.2s ease;
}

.project-card:hover .project-arrow {
  color: var(--vp-c-accent, #3eaf7c);
}

.project-desc {
  flex: 1;
  margin: 0.7rem 0 0.9rem;
  font-size: 0.88rem;
  line-height: 1.6;
  color: var(--vp-c-text-mute, #67676c);
}

.project-foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem;
}

.project-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 0.4rem;
}

.project-tag {
  font-size: 0.72rem;
  line-height: 1.4;
  padding: 0.1rem 0.55rem;
  border: 1px solid var(--vp-c-border, #e2e2e3);
  border-radius: 999px;
  color: var(--vp-c-text-mute, #67676c);
}

.project-repo {
  flex-shrink: 0;
  font-size: 0.8rem;
  font-weight: 500;
  color: var(--vp-c-accent, #3eaf7c);
  text-decoration: none !important;
}

.project-repo:hover {
  text-decoration: underline !important;
}
</style>

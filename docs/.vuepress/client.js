import { defineClientConfig } from 'vuepress/client'
import MyProjects from './components/MyProjects.vue'
import HeroTypewriter from './components/HeroTypewriter.vue'

export default defineClientConfig({
  enhance({ app }) {
    // 项目卡片组件，在 projects.md 中以 <MyProjects /> 使用
    app.component('MyProjects', MyProjects)
  },
  // 首页 Hero 打字机效果（仅在首页有 Hero 时生效）
  rootComponents: [HeroTypewriter],
})

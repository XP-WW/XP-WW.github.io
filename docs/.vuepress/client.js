import { defineClientConfig } from 'vuepress/client'
import MyProjects from './components/MyProjects.vue'

export default defineClientConfig({
  enhance({ app }) {
    // 项目卡片组件，在 projects.md 中以 <MyProjects /> 使用
    app.component('MyProjects', MyProjects)
  },
})

import { defineClientConfig } from 'vuepress/client'
import MyProjects from './components/MyProjects.vue'
import HeroTypewriter from './components/HeroTypewriter.vue'
import ThemeColorPanel from './components/ThemeColorPanel.vue'
import MusicPlayer from './components/MusicPlayer.vue'
import ToolBox from './components/ToolBox.vue'
// 工具箱：docs/tools/*.html 各工具页使用的组件
import JsonTool from './components/tools/JsonTool.vue'
import JwtTool from './components/tools/JwtTool.vue'
import Base64Tool from './components/tools/Base64Tool.vue'
import UrlTool from './components/tools/UrlTool.vue'
import TimeTool from './components/tools/TimeTool.vue'
import HashTool from './components/tools/HashTool.vue'
import UuidTool from './components/tools/UuidTool.vue'
import RegexTool from './components/tools/RegexTool.vue'
import BaseTool from './components/tools/BaseTool.vue'
import ColorTool from './components/tools/ColorTool.vue'
import UnicodeTool from './components/tools/UnicodeTool.vue'
import CaseTool from './components/tools/CaseTool.vue'
import HttpTool from './components/tools/HttpTool.vue'

export default defineClientConfig({
  enhance({ app }) {
    // 项目卡片组件，在 projects.md 中以 <MyProjects /> 使用
    // 工具箱组件，在 tools.md 中以 <ToolBox /> 使用
    app.component('MyProjects', MyProjects)
    app.component('ToolBox', ToolBox)
    // 各工具页组件
    app.component('JsonTool', JsonTool)
    app.component('JwtTool', JwtTool)
    app.component('Base64Tool', Base64Tool)
    app.component('UrlTool', UrlTool)
    app.component('TimeTool', TimeTool)
    app.component('HashTool', HashTool)
    app.component('UuidTool', UuidTool)
    app.component('RegexTool', RegexTool)
    app.component('BaseTool', BaseTool)
    app.component('ColorTool', ColorTool)
    app.component('UnicodeTool', UnicodeTool)
    app.component('CaseTool', CaseTool)
    app.component('HttpTool', HttpTool)
  },
  // 首页 Hero 打字机效果（仅在首页有 Hero 时生效）
  // 高级主题色选色面板（注入右上角外观弹层）
  // 迷你音乐播放器（左下角；rootComponents 挂在应用根部，切页面不中断播放）
  rootComponents: [HeroTypewriter, ThemeColorPanel, MusicPlayer],
})

import { defineClientConfig } from 'vuepress/client'
import { defineAsyncComponent } from 'vue'
import MyProjects from './components/MyProjects.vue'
import Showcase from './components/Showcase.vue'
import ArticleLayout from './components/ArticleLayout.vue'
import Updates from './components/Updates.vue'
import DevLinks from './components/DevLinks.vue'
import BlogHome from './components/BlogHome.vue'
import AboutMe from './components/AboutMe.vue'
import ThemeColorPanel from './components/ThemeColorPanel.vue'
import MusicPlayer from './components/MusicPlayer.vue'
import MusicButton from './components/MusicButton.vue'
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
  layouts: { Showcase, ArticleLayout },
  enhance({ app }) {
    app.component('PhotoWall', defineAsyncComponent(() => import('./components/PhotoWall.vue')))
    app.component('Updates', Updates)
    app.component('DevLinks', DevLinks)
    app.component('MusicButton', MusicButton)
    app.component('BlogHome', BlogHome)
    app.component('AboutMe', AboutMe)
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
  // 高级主题色选色面板（注入右上角外观弹层）
  // 播放器常驻应用根部，导航栏只负责展开面板，切页面不中断播放。
  rootComponents: [ThemeColorPanel, MusicPlayer],
})

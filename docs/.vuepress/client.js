import { defineClientConfig } from 'vuepress/client'
import { defineAsyncComponent, reactive } from 'vue'
import Showcase from './components/Showcase.vue'
import ArticleLayout from './components/ArticleLayout.vue'
import ArticleShelf from './components/ArticleShelf.vue'
import Updates from './components/Updates.vue'
import DevLinks from './components/DevLinks.vue'
import AboutMe from './components/AboutMe.vue'
import ThemeColorPanel from './components/ThemeColorPanel.vue'
import MusicPlayer from './components/MusicPlayer.vue'
import MusicButton from './components/MusicButton.vue'
import CommandButton from './components/CommandButton.vue'
import CommandPalette from './components/CommandPalette.vue'
import { createFocusTimer, focusKey } from './components/focusTimer.js'
import FocusStatus from './components/FocusStatus.vue'
import CabinStatus from './components/CabinStatus.vue'
import { cabinKey } from './components/cabin.js'
import LakeFocus from './components/LakeFocus.vue'
import ToolBox from './components/ToolBox.vue'

// Markdown 通过文件名引用组件，进入工具详情页时才加载对应实现。
const toolComponents = import.meta.glob('./components/tools/*Tool.vue')

export default defineClientConfig({
  layouts: { Showcase, ArticleLayout, ArticleShelf, LakeFocus },
  enhance({ app, router }) {
    // 地图选点、相册切图只改变查询参数。保留视口，历史记录和锚点仍由主题恢复。
    const scroll = router.options.scrollBehavior
    if (scroll) {
      router.options.scrollBehavior = async (to, from, saved) => {
        if (!saved && to.path === from.path && to.hash === from.hash && to.fullPath !== from.fullPath) return false
        const position = await scroll(to, from, saved)
        // Vue Router 按坐标定位锚点，需要显式传入目标为固定导航栏预留的距离。
        if (to.hash && position?.el === to.hash && position.top == null) {
          const target = document.getElementById(to.hash.slice(1))
          if (target) return { ...position, top: parseFloat(getComputedStyle(target).scrollMarginTop) || 0 }
        }
        return position
      }
    }
    app.provide(focusKey, createFocusTimer())
    app.provide(cabinKey, reactive({ earned: {}, temporary: false }))
    app.component('PhotoWall', defineAsyncComponent(() => import('./components/PhotoWall.vue')))
    app.component('Updates', Updates)
    app.component('DevLinks', DevLinks)
    app.component('MusicButton', MusicButton)
    app.component('CommandButton', CommandButton)
    app.component('BlogHome', defineAsyncComponent(() => import('./components/BlogHome.vue')))
    app.component('AboutMe', AboutMe)
    app.component('MyProjects', defineAsyncComponent(() => import('./components/MyProjects.vue')))
    app.component('ToolBox', ToolBox)
    for (const [path, load] of Object.entries(toolComponents)) {
      const name = path.split('/').pop().replace('.vue', '')
      app.component(name, defineAsyncComponent(load))
    }
  },
  // 高级主题色选色面板（注入右上角外观弹层）
  // 播放器常驻应用根部，导航栏只负责展开面板，切页面不中断播放。
  rootComponents: [ThemeColorPanel, MusicPlayer, CabinStatus, FocusStatus, CommandPalette],
})

<script setup>
// 程序员工具箱索引页：分类卡片导航，点击跳转对应工具页面
// 所有工具均为纯前端实现，在浏览器本地运行，不经过任何服务器

import { computed, defineComponent, h, onBeforeUnmount, onMounted, ref } from 'vue'

// ---------- 图标（统一线性风格：24 视口 / 描边 / 圆角端点） ----------

const svg = (nodes) =>
  defineComponent({
    name: 'ToolIcon',
    render: () =>
      h(
        'svg',
        {
          viewBox: '0 0 24 24',
          fill: 'none',
          stroke: 'currentColor',
          'stroke-width': 1.8,
          'stroke-linecap': 'round',
          'stroke-linejoin': 'round',
          width: 22,
          height: 22,
          'aria-hidden': 'true',
        },
        nodes.map((n) => h(n.t, n.a)),
      ),
  })

const P = (d) => ({ t: 'path', a: { d } })
const L = (x1, y1, x2, y2) => ({ t: 'line', a: { x1, y1, x2, y2 } })
const C = (cx, cy, r) => ({ t: 'circle', a: { cx, cy, r } })

const icons = {
  json: svg([
    P('M8 3H7a2 2 0 0 0-2 2v4a2 2 0 0 1-2 2 2 2 0 0 1 2 2v4a2 2 0 0 0 2 2h1'),
    P('M16 3h1a2 2 0 0 1 2 2v4a2 2 0 0 0 2 2 2 2 0 0 0-2 2v4a2 2 0 0 1-2 2h-1'),
  ]),
  jwt: svg([
    P('M21 2l-2 2m-7.61 7.61a5.5 5.5 0 1 1-7.778 7.778 5.5 5.5 0 0 1 7.777-7.777zm0 0L15.5 7.5m0 0 3 3L22 7l-3-3m-3.5 3.5L19 4'),
  ]),
  base64: svg([P('m16 18 6-6-6-6'), P('m8 6-6 6 6 6')]),
  url: svg([
    P('M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71'),
    P('M14 11a5 5 0 0 0-7.54.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71'),
  ]),
  time: svg([C(12, 12, 10), P('M12 6v6l4 2')]),
  hash: svg([L(4, 9, 20, 9), L(4, 15, 20, 15), P('M10 3 8 21'), P('m16 3-2 18')]),
  uuid: svg([
    P('M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z'),
    P('m9 12 2 2 4-4'),
  ]),
  regex: svg([P('M3 5h18v14H3z'), P('M12 9.5v5'), P('m9.8 10.75 4.4 2.5'), P('m14.2 10.75-4.4 2.5')]),
  base: svg([{ t: 'ellipse', a: { cx: 8.5, cy: 12, rx: 2.8, ry: 4 } }, L(16, 8, 16, 16)]),
  color: svg([
    P('M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.9 0 1.7-.7 1.7-1.7 0-.5-.2-.9-.5-1.2a1.6 1.6 0 0 1-.4-1.1c0-.9.8-1.7 1.7-1.7h2.1c2.8 0 5.4-2.3 5.4-5.2C22 6 17.5 2 12 2z'),
    { t: 'circle', a: { cx: 7.3, cy: 10.3, r: 1.1, fill: 'currentColor', stroke: 'none' } },
    { t: 'circle', a: { cx: 12, cy: 7.3, r: 1.1, fill: 'currentColor', stroke: 'none' } },
    { t: 'circle', a: { cx: 16.7, cy: 10.3, r: 1.1, fill: 'currentColor', stroke: 'none' } },
  ]),
  unicode: svg([
    P('m5 8 6 6'),
    P('m4 14 6-6 2-3'),
    P('M2 5h12'),
    P('M7 2h1'),
    P('m22 22-5-10-5 10'),
    P('M14 18h6'),
  ]),
  case: svg([P('m4 4 8 0'), L(8, 4, 8, 20), P('m12.5 20 4-9 4 9'), P('M14 16.5h5')]),
  // 纸飞机（发送）
  http: svg([P('M22 2 11 13'), P('M22 2 15 22l-4-9-9-4Z')]),
}

// ---------- 工具注册表（分类，path 为独立工具页） ----------

const categories = [
  {
    name: '开发调试',
    tools: [
      { key: 'http', name: 'API 请求调试', desc: '类 Postman 接口测试：方法 / 请求头 / 参数 / Body', path: '/tools/http.html' },
      { key: 'json', name: 'JSON 格式化', desc: '美化、压缩、校验、按键排序', path: '/tools/json.html' },
      { key: 'jwt', name: 'Token 解析', desc: '解析 JWT，支持 HS 系列签名校验', path: '/tools/jwt.html' },
      { key: 'regex', name: '正则测试', desc: '匹配高亮、捕获组、替换测试', path: '/tools/regex.html' },
    ],
  },
  {
    name: '编码解码',
    tools: [
      { key: 'base64', name: 'Base64', desc: '文本 / 图片 / 文件，URL 安全格式', path: '/tools/base64.html' },
      { key: 'url', name: 'URL 编解码', desc: '多种编码模式、查询参数解析', path: '/tools/url.html' },
      { key: 'unicode', name: 'Unicode 转义', desc: '中文 ⇄ \\uXXXX，字符码点明细', path: '/tools/unicode.html' },
    ],
  },
  {
    name: '计算生成',
    tools: [
      { key: 'hash', name: '哈希计算', desc: 'MD5 / SHA-1 / 256 / 384 / 512', path: '/tools/hash.html' },
      { key: 'time', name: '时间戳转换', desc: '秒/毫秒自动识别，双向互转', path: '/tools/time.html' },
      { key: 'base', name: '进制转换', desc: '二/八/十/十六进制，支持大数', path: '/tools/base.html' },
      { key: 'uuid', name: 'UUID / 密码', desc: 'UUID 批量生成、高强度随机密码', path: '/tools/uuid.html' },
    ],
  },
  {
    name: '设计文本',
    tools: [
      { key: 'color', name: '颜色转换', desc: 'HEX / RGB / HSL 互转 + 色阶', path: '/tools/color.html' },
      { key: 'case', name: '命名风格', desc: '驼峰 / 下划线 / 短横线 / 常量互转', path: '/tools/case.html' },
    ],
  },
]

const allTools = categories.flatMap((c) => c.tools)

// ---------- 搜索过滤 ----------

const keyword = ref('')
const filteredCategories = computed(() => {
  const kw = keyword.value.trim().toLowerCase()
  if (!kw) return categories
  const match = (t) => t.name.toLowerCase().includes(kw) || t.desc.toLowerCase().includes(kw)
  return categories
    .map((c) => ({ ...c, tools: c.tools.filter(match) }))
    .filter((c) => c.tools.length > 0)
})
const empty = computed(() => filteredCategories.value.length === 0)

// Esc 清空搜索
function onKeydown(e) {
  if (e.key === 'Escape' && document.activeElement?.closest('.toolbox-search')) {
    keyword.value = ''
  }
}
onMounted(() => document.addEventListener('keydown', onKeydown))
onBeforeUnmount(() => document.removeEventListener('keydown', onKeydown))
</script>

<template>
  <div class="toolbox">
    <div class="toolbox-bar">
      <div class="toolbox-search">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" width="16" height="16" aria-hidden="true">
          <circle cx="11" cy="11" r="8" />
          <path d="m21 21-4.3-4.3" />
        </svg>
        <input
          v-model="keyword"
          type="search"
          placeholder="搜索工具，如：json、时间戳、base64…"
          aria-label="搜索工具"
        />
        <kbd v-if="keyword" class="toolbox-kbd" @click="keyword = ''">清除</kbd>
      </div>
      <span class="toolbox-count">{{ allTools.length }} 个工具 · 全部本地运行</span>
    </div>

    <section v-for="cat in filteredCategories" :key="cat.name" class="toolbox-section">
      <h2 class="toolbox-cat-title">
        {{ cat.name }}
        <span class="toolbox-cat-line"></span>
      </h2>
      <div class="toolbox-grid">
        <a v-for="tool in cat.tools" :key="tool.key" class="toolbox-card" :href="tool.path">
          <span class="toolbox-card-main">
            <span class="toolbox-icon-tile">
              <component :is="icons[tool.key]" />
            </span>
            <span class="toolbox-card-text">
              <span class="toolbox-name">{{ tool.name }}</span>
              <span class="toolbox-desc">{{ tool.desc }}</span>
            </span>
          </span>
          <svg class="toolbox-arrow" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" width="16" height="16" aria-hidden="true">
            <path d="M5 12h14" />
            <path d="m12 5 7 7-7 7" />
          </svg>
        </a>
      </div>
    </section>

    <p v-if="empty" class="toolbox-empty">没有找到「{{ keyword }}」相关的工具</p>
  </div>
</template>

<style scoped>
.toolbox-bar {
  display: flex;
  align-items: center;
  gap: 1rem;

  margin-bottom: 1.8rem;
  padding: 0.35rem;

  border: 1px solid var(--vp-c-border);
  border-radius: 10px;
  background: var(--vp-c-bg-elv);
}

.toolbox-search {
  display: flex;
  flex: 1;
  align-items: center;
  gap: 0.5rem;

  padding: 0.35rem 0.7rem;

  color: var(--vp-c-text-subtle);

  input {
    flex: 1;
    border: none;
    outline: none;

    color: var(--vp-c-text);
    background: transparent;

    font-size: 0.9rem;

    &::placeholder {
      color: var(--vp-c-text-subtle);
    }
    &::-webkit-search-cancel-button {
      display: none;
    }
  }
}

.toolbox-kbd {
  flex-shrink: 0;
  padding: 0.1rem 0.45rem;
  border: 1px solid var(--vp-c-border);
  border-radius: 5px;

  color: var(--vp-c-text-mute);
  background: var(--vp-c-bg-soft);

  font-size: 0.72rem;
  font-family: inherit;
  cursor: pointer;
}

.toolbox-count {
  flex-shrink: 0;
  padding-right: 0.6rem;

  color: var(--vp-c-text-subtle);
  font-size: 0.78rem;
  white-space: nowrap;
}

.toolbox-section {
  margin-bottom: 1.8rem;
}

.toolbox-cat-title {
  display: flex;
  align-items: center;
  gap: 0.8rem;

  margin: 0 0 0.9rem;

  font-size: 0.85rem;
  font-weight: 600;
  letter-spacing: 0.08em;
  color: var(--vp-c-text-mute);
}

.toolbox-cat-line {
  flex: 1;
  height: 1px;
  background: var(--vp-c-border);
}

.toolbox-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(15rem, 1fr));
  gap: 0.9rem;
}

.toolbox-card {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.6rem;

  padding: 0.9rem 1rem;
  border: 1px solid var(--vp-c-border);
  border-radius: 10px;

  background: var(--vp-c-bg-elv);

  text-align: left;
  text-decoration: none;

  transition:
    transform 0.18s ease,
    border-color 0.18s ease,
    box-shadow 0.18s ease;

  &:hover {
    transform: translateY(-2px);
    border-color: var(--vp-c-accent);
    box-shadow: 0 6px 18px rgba(0, 0, 0, 0.1);

    .toolbox-arrow {
      opacity: 1;
      transform: translateX(0);
      color: var(--vp-c-accent);
    }
  }
}

.toolbox-card-main {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  min-width: 0;
}

.toolbox-icon-tile {
  display: flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;

  width: 2.4rem;
  height: 2.4rem;
  border-radius: 8px;

  color: var(--vp-c-accent);
  background: var(--vp-c-accent-soft);
}

.toolbox-card-text {
  display: flex;
  flex-direction: column;
  gap: 0.15rem;
  min-width: 0;
}

.toolbox-name {
  font-weight: 600;
  font-size: 0.92rem;
  color: var(--vp-c-text);
}

.toolbox-desc {
  overflow: hidden;

  font-size: 0.78rem;
  color: var(--vp-c-text-subtle);
  line-height: 1.4;
  white-space: nowrap;
  text-overflow: ellipsis;
}

.toolbox-arrow {
  flex-shrink: 0;

  color: var(--vp-c-text-subtle);

  opacity: 0;
  transform: translateX(-4px);

  transition:
    opacity 0.18s ease,
    transform 0.18s ease;
}

.toolbox-empty {
  padding: 3rem 0;

  color: var(--vp-c-text-subtle);
  font-size: 0.9rem;
  text-align: center;
}

@media (max-width: 719px) {
  .toolbox-bar {
    flex-direction: column;
    align-items: stretch;
    gap: 0.4rem;

    padding: 0.6rem;
  }

  .toolbox-count {
    padding: 0 0.3rem;
  }

  .toolbox-grid {
    grid-template-columns: 1fr;
    gap: 0.7rem;
  }
}
</style>

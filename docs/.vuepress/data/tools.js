// 首页、工具箱和全站搜索共用。key 对应 docs/tools 下的同名 Markdown 文件。
export const tools = [
  { key: 'json', name: 'JSON 格式化', desc: '美化、压缩与校验', category: '开发调试', color: '#2671ee', aliases: '按键排序' },
  { key: 'time', name: '时间戳转换', desc: '时间戳与日期互转', category: '计算生成', color: '#8d54d6', aliases: 'unix 秒 毫秒' },
  { key: 'base64', name: 'Base64 编解码', desc: '文本、图片与文件转换', category: '编码解码', color: '#059c81', aliases: 'URL 安全格式' },
  { key: 'color', name: '颜色转换', desc: 'HEX、RGB、HSL 互转', category: '设计文本', color: '#ed8137', aliases: '色阶 取色' },
  { key: 'pixel', name: '像素画工坊', desc: '照片转像素画，导出 PNG', category: '设计文本', color: '#b34471', aliases: '图片 马赛克 调色板 像素风 pixel art 抖色 复古' },
  { key: 'http', name: 'API 请求调试', desc: '发送请求与查看响应', category: '开发调试', color: '#1396cb', aliases: '接口测试 Postman GET POST 参数 请求头 Body' },
  { key: 'jwt', name: 'Token 解析', desc: 'JWT 解析与签名校验', category: '开发调试', color: '#e39310', aliases: 'HS256 HS384 HS512' },
  { key: 'regex', name: '正则测试', desc: '高亮匹配与替换测试', category: '开发调试', color: '#9c64d6', aliases: '正则表达式 捕获组' },
  { key: 'url', name: 'URL 编解码', desc: '网址编码与参数解析', category: '编码解码', color: '#167fb7', aliases: '查询参数 URI' },
  { key: 'unicode', name: 'Unicode 转义', desc: '中文转义与码点查询', category: '编码解码', color: '#3269ef', aliases: 'UTF-8 字符' },
  { key: 'hash', name: '哈希计算', desc: 'MD5 与 SHA 系列摘要', category: '计算生成', color: '#c35582', aliases: 'SHA-1 SHA-256 SHA-384 SHA-512' },
  { key: 'base', name: '进制转换', desc: '二、八、十、十六进制', category: '计算生成', color: '#098a89', aliases: '大数 BigInt' },
  { key: 'uuid', name: 'UUID / 密码', desc: '批量生成与强度评估', category: '计算生成', color: '#4b69c7', aliases: '随机密码' },
  { key: 'case', name: '命名风格', desc: '驼峰、下划线等互转', category: '设计文本', color: '#ba6c36', aliases: '短横线 常量 帕斯卡 大小写' },
].map((tool) => ({
  ...tool,
  path: `/tools/${tool.key}.html`,
  keywords: [tool.key, tool.category, tool.aliases].join(' '),
}))

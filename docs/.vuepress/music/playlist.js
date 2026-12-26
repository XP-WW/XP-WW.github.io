// 博客音乐播放器歌单
//
// 把 mp3/m4a 文件放到 docs/.vuepress/public/music/ 下，
// 然后通过 /music/文件名 引用（cover 同理，没有封面可去掉该字段）。
// duration 是以秒为单位的时长，首次播放前即可显示，无需预读音频。

export default [
  { name: '知我', artist: '国风堂 / 哦漏', url: '/music/知我.m4a', duration: 277 },
]

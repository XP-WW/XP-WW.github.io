// 按省级行政区分组，首项为默认选区。增删地点后需运行 scripts/build-atlas.py，详见 MAINTENANCE.md。
// 可选 story（公开短文）、visitedAt（首次到访日期 YYYY-MM-DD）、link 和 linkText（站内游记或相册）。
// 照片在站长入口手动关联，或用 photos/原文件名.place.txt 指定此处的 name。不读取拍摄定位。
// 取自 GeoNames https://download.geonames.org/export/dump/cities15000.zip
// CC BY 4.0 https://creativecommons.org/licenses/by/4.0/ 。行尾编号对应 https://www.geonames.org/{编号}/ 。
// WGS84 市区代表点，四舍五入至小数点后两位。自治州取州府康定、马尔康、西昌、大理或楚雄的代表点。
// 仅用于标注到访的城市或州，不表示个人的具体落脚点或旅行顺序。
export const places = [
  { name: '成都', fullName: '成都市', region: '四川', label: '常驻地', lat: 30.67, lon: 104.07, link: '/intro.html', linkText: '关于我' }, // 1815286
  { name: '德阳', fullName: '德阳市', region: '四川', label: '到访', lat: 31.13, lon: 104.38 }, // 1812961
  { name: '遂宁', fullName: '遂宁市', region: '四川', label: '到访', lat: 30.51, lon: 105.57 }, // 1793900
  { name: '南充', fullName: '南充市', region: '四川', label: '到访', lat: 30.80, lon: 106.08 }, // 1800146
  { name: '眉山', fullName: '眉山市', region: '四川', label: '到访', lat: 30.04, lon: 103.84 }, // 1800818
  { name: '雅安', fullName: '雅安市', region: '四川', label: '到访', lat: 29.99, lon: 103.00 }, // 1787816
  { name: '甘孜', fullName: '甘孜藏族自治州', region: '四川', label: '到访', lat: 30.00, lon: 101.96 }, // 1802171
  { name: '宜宾', fullName: '宜宾市', region: '四川', label: '到访', lat: 28.76, lon: 104.64 }, // 1786770
  { name: '绵阳', fullName: '绵阳市', region: '四川', label: '到访', lat: 31.47, lon: 104.68 }, // 1800627
  { name: '阿坝', fullName: '阿坝藏族羌族自治州', region: '四川', label: '到访', lat: 31.90, lon: 102.22 }, // 1816868
  { name: '自贡', fullName: '自贡市', region: '四川', label: '到访', lat: 29.34, lon: 104.78 }, // 1783745
  { name: '内江', fullName: '内江市', region: '四川', label: '到访', lat: 29.58, lon: 105.06 }, // 1799491
  { name: '资阳', fullName: '资阳市', region: '四川', label: '到访', lat: 30.12, lon: 104.65 }, // 1783683
  { name: '乐山', fullName: '乐山市', region: '四川', label: '到访', lat: 29.56, lon: 103.76 }, // 1804153
  { name: '广安', fullName: '广安市', region: '四川', label: '到访', lat: 30.47, lon: 106.64 }, // 1799194
  { name: '攀枝花', fullName: '攀枝花市', region: '四川', label: '到访', lat: 26.59, lon: 101.71 }, // 6929460
  { name: '凉山', fullName: '凉山彝族自治州', region: '四川', label: '到访', lat: 27.90, lon: 102.26 }, // 1789647
  { name: '重庆', fullName: '重庆市', region: '重庆', label: '到访', lat: 29.56, lon: 106.56 }, // 1814906
  { name: '铜仁', fullName: '铜仁市', region: '贵州', label: '到访', lat: 27.72, lon: 109.19 }, // 1792592
  { name: '衡阳', fullName: '衡阳市', region: '湖南', label: '到访', lat: 26.89, lon: 112.62 }, // 1808370
  { name: '邵阳', fullName: '邵阳市', region: '湖南', label: '到访', lat: 27.24, lon: 111.46 }, // 1816920
  { name: '怀化', fullName: '怀化市', region: '湖南', label: '到访', lat: 27.56, lon: 110.00 }, // 1807689
  { name: '郴州', fullName: '郴州市', region: '湖南', label: '到访', lat: 25.80, lon: 113.03 }, // 1815059
  { name: '大理', fullName: '大理白族自治州', region: '云南', label: '到访', lat: 25.58, lon: 100.21 }, // 1814093
  { name: '楚雄', fullName: '楚雄彝族自治州', region: '云南', label: '到访', lat: 25.04, lon: 101.55 }, // 1814760
  { name: '海口', fullName: '海口市', region: '海南', label: '到访', lat: 20.03, lon: 110.35 }, // 1809078
  { name: '三亚', fullName: '三亚市', region: '海南', label: '到访', lat: 18.25, lon: 109.51 }, // 1796556
]

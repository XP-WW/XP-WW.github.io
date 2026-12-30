// 仅接受站长手填的日历日期。不要把只标注年月的照片归到具体某一天。
export function validTakenAt(value) {
  if (typeof value !== 'string' || !/^[1-9]\d{3}-(0[1-9]|1[0-2])(?:-\d\d)?$/.test(value)) return false
  if (value.length === 7) return true
  const date = new Date(value)
  return Number.isFinite(date.valueOf()) && date.toISOString().slice(0, 10) === value
}

export function formatTakenAt(value) {
  if (!value) return '未标注拍摄时间'
  const [year, month, day] = value.split('-')
  return year + ' 年 ' + Number(month) + ' 月' + (day ? ' ' + Number(day) + ' 日' : '')
}

export const photoMonth = photo => photo.takenAt?.slice(0, 7) || 'unknown'
export const photoCity = photo => photo.place || 'unknown'

// 日期相同或缺失时保留原有文件排序。时光轴、缩略条、轮播用同一份筛选后的顺序。
export function buildTimeline(photos, month = '', city = '') {
  const groups = []
  const items = photos.filter(photo =>
    (!month || month === photoMonth(photo)) && (!city || city === photoCity(photo)))
    .sort((a, b) => (b.takenAt || '').localeCompare(a.takenAt || ''))
  for (const [index, photo] of items.entries()) {
    const key = photoMonth(photo)
    if (groups.at(-1)?.key !== key) {
      groups.push({ key, label: formatTakenAt(key === 'unknown' ? '' : key), start: index, photos: [] })
    }
    groups.at(-1).photos.push(photo)
  }
  return { items, groups }
}

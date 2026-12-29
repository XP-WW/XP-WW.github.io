// 进度只保存在本机。读完后再次打开文章从头开始。
export const saveFrom = 0.08
export const readToEnd = 0.98
const key = path => 'SUHE_READING:' + path

export function getPosition(path) {
  try {
    const saved = Number(localStorage.getItem(key(path)))
    if (saved >= saveFrom && saved < readToEnd) return saved
  } catch { /* 禁用存储时仍可正常阅读。 */ }
  return 0
}

export function savePosition(path, position) {
  try {
    if (position) localStorage.setItem(key(path), String(position))
    else localStorage.removeItem(key(path))
  } catch { /* 禁用存储时仍可正常阅读。 */ }
}

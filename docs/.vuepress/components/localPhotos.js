// 本机照片只保存在当前来源的 IndexedDB，不随浏览器请求发送。
function transaction(mode, action) {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('suhe-photo-wall', 1)
    request.onupgradeneeded = () => request.result.createObjectStore('photos', { keyPath: 'id', autoIncrement: true })
    request.onerror = () => reject(request.error)
    request.onsuccess = () => {
      const db = request.result
      const tx = db.transaction('photos', mode)
      const result = action(tx.objectStore('photos'))
      tx.oncomplete = () => resolve(result.result)
      tx.onabort = () => reject(tx.error)
      db.close()
    }
  })
}

function displayPhoto({ id, title, width, height, full, small }) {
  const extension = full.type === 'image/webp' ? '.webp' : '.png'
  return { id, title, width, height, extension, local: true, src: URL.createObjectURL(full), thumb: URL.createObjectURL(small) }
}

export function releasePhoto(photo) {
  URL.revokeObjectURL(photo.src)
  URL.revokeObjectURL(photo.thumb)
}

export async function readPhotos() {
  const photos = await transaction('readonly', store => store.getAll())
  return photos.reverse().map(displayPhoto)
}

export const deletePhoto = id => transaction('readwrite', store => store.delete(id))

export async function renamePhoto(id, title) {
  await transaction('readwrite', store => {
    const item = store.get(id)
    item.onsuccess = () => {
      if (!item.result) return store.transaction.abort()
      store.put({ ...item.result, title })
    }
    return item
  })
}

function resize(bitmap, max, quality) {
  const ratio = Math.min(1, max / Math.max(bitmap.width, bitmap.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, Math.round(bitmap.width * ratio))
  canvas.height = Math.max(1, Math.round(bitmap.height * ratio))
  const ctx = canvas.getContext('2d')
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  return new Promise((resolve, reject) => {
    canvas.toBlob(blob => {
      canvas.width = canvas.height = 0
      if (blob) resolve(blob)
      else reject(new Error('压缩失败'))
    }, 'image/webp', quality)
  })
}

export async function savePhoto(file) {
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) throw new Error('请使用 JPG、PNG 或 WebP')
  if (file.size > 25 * 1024 * 1024) throw new Error('单张照片不能超过 25 MB')
  const bitmap = await createImageBitmap(file)
  try {
    const title = file.name.replace(/\.[^.]+$/, '').trim().slice(0, 80) || '未命名'
    const full = await resize(bitmap, 2400, 0.85)
    const small = Math.max(bitmap.width, bitmap.height) <= 800 ? full : await resize(bitmap, 800, 0.78)
    const photo = { title, full, small, width: bitmap.width, height: bitmap.height }
    const id = await transaction('readwrite', store => store.add(photo))
    return displayPhoto({ id, ...photo })
  } finally {
    bitmap.close()
  }
}

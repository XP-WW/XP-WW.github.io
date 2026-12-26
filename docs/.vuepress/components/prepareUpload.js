// 只发布重新编码的图像，避免把原片中的 GPS、设备信息写进公开仓库。
export async function prepareUpload(file) {
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
    throw new Error('请选择 JPG、PNG 或 WebP 照片。')
  }
  if (file.size > 25 * 1024 * 1024) throw new Error('请选择小于 25 MB 的照片。')

  const image = await createImageBitmap(file).catch(() => {
    throw new Error('无法读取这张照片，请重新选择。')
  })
  const canvas = document.createElement('canvas')
  try {
    const scale = Math.min(1, 2400 / Math.max(image.width, image.height))
    canvas.width = Math.max(1, Math.round(image.width * scale))
    canvas.height = Math.max(1, Math.round(image.height * scale))
    const ctx = canvas.getContext('2d')
    ctx.imageSmoothingQuality = 'high'
    ctx.fillStyle = '#fff'
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    ctx.drawImage(image, 0, 0, canvas.width, canvas.height)
    const photo = await new Promise(resolve => canvas.toBlob(resolve, 'image/jpeg', 0.9))
    if (!photo || photo.type !== 'image/jpeg' || photo.size > 8 * 1024 * 1024) {
      throw new Error('照片压缩失败，请尝试较小的照片。')
    }
    return photo
  } finally {
    image.close()
    canvas.width = canvas.height = 0
  }
}

// 单位质量。先更新速度，再用新速度更新位置，时间单位为秒。
export const dt = 1 / 120

// 只接受两个滑块实际可选的十进制整数，不从网址读取代码。
export function readParameters(stiffness, damping) {
  if (![stiffness, damping].every(value => typeof value === 'string' && /^[1-9]\d{0,2}$/.test(value))) return
  const k = Number(stiffness)
  const c = Number(damping)
  if (k >= 25 && k <= 225 && k % 5 === 0 && c >= 4 && c <= 40) return { k, c }
}

export function move(point, target, k, damping) {
  const acceleration = k * (target - point.x) - damping * point.v
  point.v += acceleration * dt
  point.x += point.v * dt
}

// 从静止出发，在同一时间尺度上比较不同参数，避免鼠标轨迹影响结果。
export function response(k, damping) {
  const point = { x: 0, v: 0 }
  const samples = [0]
  for (let i = 0; i < 240; i++) {
    move(point, 100, k, damping)
    samples.push(point.x)
  }
  return samples
}

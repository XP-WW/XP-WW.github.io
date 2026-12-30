// 每片林地两排，按完成顺序交错种下。保留固定位置，让后来的树长在旧树旁。
export const slots = [[108, 158], [148, 115], [44, 153], [205, 111], [177, 162], [85, 117], [230, 154], [27, 110]]
export const species = ['山樱', '青松', '银杏', '红枫']
export const stages = ['树苗', '小树', '大树']

export function groveOf(trees, page) {
  const start = (page - 1) * slots.length
  return trees.slice(start, start + slots.length).map((round, i) => {
    const index = start + i
    const age = trees.length - index - 1
    const [x, y] = slots[i]
    return {
      ...round, x, y, number: index + 1,
      kind: (index + page - 1) % species.length,
      stage: age >= 3 ? 2 : age >= 1 ? 1 : 0,
      untilNext: age >= 3 ? 0 : age === 0 ? 1 : 3 - age,
    }
  })
}

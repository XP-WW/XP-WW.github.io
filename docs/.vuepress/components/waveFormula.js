// 只解释算式。字符上限同时约束语法树深度和每行的计算量。
export const maxLength = 120

export function parseWave(source) {
  if (source.length > maxLength) throw new Error('公式最长 120 个字符。')
  let pos = 0

  function take(pattern) {
    while (/\s/.test(source.charAt(pos))) pos++
    const token = source.slice(pos).match(pattern)?.[0]
    if (token) pos += token.length
    return token
  }

  function fail(message) {
    throw new Error(`第 ${pos + 1} 个字符处，${message}`)
  }

  function atom() {
    if (take(/^-/)) {
      const next = atom()
      return (y, t) => -next(y, t)
    }
    const number = take(/^(?:\d+\.?\d*|\.\d+)/)
    if (number) {
      const value = Number(number)
      return () => value
    }
    if (take(/^y/)) return (y) => y
    if (take(/^t/)) return (_, t) => t
    const fn = take(/^Math\.(?:sin|cos)/)
    if (!take(/^\(/)) fail(fn ? '函数名后需要 (。' : '请输入数字、y、t、括号或 Math.sin / Math.cos。')
    const inner = expression()
    if (!take(/^\)/)) fail('缺少右括号 )。')
    if (!fn) return inner
    const trig = fn === 'Math.sin' ? Math.sin : Math.cos
    return (y, t) => trig(inner(y, t))
  }

  function expression(minPriority = 1) {
    let left = atom()
    while (true) {
      const op = take(minPriority === 1 ? /^[+\-*/]/ : /^[*/]/)
      if (!op) return left
      const a = left
      const b = op === '+' || op === '-' ? expression(2) : atom()
      if (op === '+') left = (y, t) => a(y, t) + b(y, t)
      if (op === '-') left = (y, t) => a(y, t) - b(y, t)
      if (op === '*') left = (y, t) => a(y, t) * b(y, t)
      if (op === '/') left = (y, t) => a(y, t) / b(y, t)
    }
  }

  const result = expression()
  if (pos < source.length) fail('请检查运算符或多余的字符。')
  return (y, t) => {
    const offset = result(y, t)
    if (!Number.isFinite(offset)) throw new Error('结果不是有限数，请检查除数是否为 0 或数字是否过大。')
    return offset
  }
}

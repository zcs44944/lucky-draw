/**
 * 随机工具：所有随机源统一使用 crypto.getRandomValues，禁止 Math.random。
 * 采用拒绝采样消除取模偏差（modulo bias）。
 */

const UINT32_SPACE = 2 ** 32

/** 单个无偏 32 位无符号整数 */
export function randomUint32(): number {
  return crypto.getRandomValues(new Uint32Array(1))[0]
}

/** [0, maxExclusive) 无偏随机整数 */
export function randomInt(maxExclusive: number): number {
  if (!Number.isInteger(maxExclusive) || maxExclusive <= 0) {
    throw new Error('randomInt 的 maxExclusive 必须为大于 0 的整数')
  }
  const limit = Math.floor(UINT32_SPACE / maxExclusive) * maxExclusive
  let value = randomUint32()
  while (value >= limit) {
    value = randomUint32()
  }
  return value % maxExclusive
}

/** 权重归一：undefined / 0 / 负数兜底为 1；0.5 等合法小数保留相对概率 */
export function normalizeWeight(item: object): number {
  const weight = 'weight' in item ? (item as { weight?: number }).weight : undefined
  return typeof weight === 'number' && weight > 0 ? weight : 1
}

/** 无放回均匀采样：部分 Fisher-Yates，绝不重复 */
export function unbiasedSample<T>(pool: readonly T[], count: number): T[] {
  if (!Number.isInteger(count) || count < 0) {
    throw new Error('抽取数量必须为非负整数')
  }
  if (count > pool.length) {
    throw new Error(`抽取数量超过候选池大小：需要 ${count} 人，当前仅 ${pool.length} 人`)
  }
  const copy = [...pool]
  const n = copy.length
  for (let i = 0; i < count; i++) {
    const j = i + randomInt(n - i)
    ;[copy[i], copy[j]] = [copy[j], copy[i]]
  }
  return copy.slice(0, count)
}

/** 无放回加权轮盘赌；每抽一次遍历剩余池并扣除已选权重，复杂度 O(n·k) */
export function weightedSample<T extends object>(pool: readonly T[], count: number): T[] {
  if (!Number.isInteger(count) || count < 0) {
    throw new Error('抽取数量必须为非负整数')
  }
  if (count > pool.length) {
    throw new Error(`抽取数量超过候选池大小：需要 ${count} 人，当前仅 ${pool.length} 人`)
  }
  if (count === 0) return []

  const remaining = pool.map((item) => ({ item, weight: normalizeWeight(item) }))
  const totalWeight = remaining.reduce((sum, entry) => sum + entry.weight, 0)
  // 防御：归一后权重均为正数，总和必然 > 0；异常时降级均匀采样
  if (!(totalWeight > 0) || !Number.isFinite(totalWeight)) {
    return unbiasedSample(pool, count)
  }

  const picked: T[] = []
  let currentTotal = totalWeight
  for (let k = 0; k < count; k++) {
    const ticket = (randomUint32() / UINT32_SPACE) * currentTotal
    let cumulative = 0
    let chosenIndex = remaining.length - 1
    for (let i = 0; i < remaining.length; i++) {
      cumulative += remaining[i].weight
      if (ticket < cumulative) {
        chosenIndex = i
        break
      }
    }
    const [chosen] = remaining.splice(chosenIndex, 1)
    currentTotal -= chosen.weight
    picked.push(chosen.item)
  }
  return picked
}

/** 原地 Fisher-Yates 洗牌 */
export function fisherYatesShuffle<T>(arr: T[]): T[] {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = randomInt(i + 1)
    ;[arr[i], arr[j]] = [arr[j], arr[i]]
  }
  return arr
}

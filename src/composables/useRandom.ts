/**
 * 随机工具：所有随机源统一 crypto.getRandomValues，禁止 Math.random。
 * 拒绝采样消除取模偏差，Fisher–Yates 保证无偏洗牌。
 */

const UINT32_SPACE = 2 ** 32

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

/** 无放回均匀采样：部分 Fisher-Yates */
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

/** 原地 Fisher-Yates 洗牌 */
export function fisherYatesShuffle<T>(arr: T[]): T[] {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = randomInt(i + 1)
    ;[arr[i], arr[j]] = [arr[j], arr[i]]
  }
  return arr
}

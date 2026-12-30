import type { AppSettings, DrawResult, Participant, Prize, Winner } from '@/types'
import { fisherYatesShuffle, unbiasedSample } from '@/composables/useRandom'

/**
 * 单次抽奖核心：纯函数，不操作 store、不读写存储、不修改入参。
 * 「每人最多中奖一次」的候选池维护、状态锁与历史写入由 store / 视图层负责。
 * 内定开关关闭时直接丢弃 fixedMap（等价空对象）。
 */
export function drawOnePrize(
  pool: Participant[],
  prize: Prize,
  settings: AppSettings,
): DrawResult {
  const fixedMap = settings.enableFixed ? settings.fixedMap : {}

  if (prize.count <= 0) throw new Error('奖项抽取数量必须大于 0')
  if (pool.length < prize.count) {
    throw new Error(`有效候选人数不足：需要 ${prize.count} 人，当前仅 ${pool.length} 人`)
  }

  // 内定人员从候选池中筛出，且不超过奖项名额
  const fixedIds = new Set(fixedMap[prize.id] ?? [])
  const takeFixed = pool.filter((p) => fixedIds.has(p.id)).slice(0, prize.count)
  const fixedSet = new Set(takeFixed.map((p) => p.id))

  const remainCount = prize.count - takeFixed.length
  const remainingPool = pool.filter((p) => !fixedSet.has(p.id))
  const randomWinners = remainCount > 0 ? unbiasedSample(remainingPool, remainCount) : []

  const winners: Winner[] = [
    ...takeFixed.map((p) => ({ ...p, isFixed: true })),
    ...randomWinners.map((p) => ({ ...p, isFixed: false })),
  ]
  // 洗牌避免暴露内定人员的顺序
  fisherYatesShuffle(winners)

  return {
    prizeId: prize.id,
    prizeName: prize.name,
    winners,
    timestamp: Date.now(),
  }
}

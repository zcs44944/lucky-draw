import type { AppSettings, DrawResult, Participant, Prize, Winner } from '@/types'
import { fisherYatesShuffle, unbiasedSample, weightedSample } from '@/composables/useRandom'

/**
 * 单次抽奖核心：纯函数，不操作 store、不读写存储、不修改入参。
 * 候选池维护（移除已中奖者）、状态锁、写入历史均由 store / 视图层负责。
 */
export function drawOnePrize(
  pool: Participant[],
  prize: Prize,
  settings: AppSettings,
): DrawResult {
  // 0. 定向开关：关闭时两张表视为空，算法层直接丢弃
  const fixedMap = settings.enableAdmin ? settings.fixedMap : {}
  const excludeMap = settings.enableAdmin ? settings.excludeMap : {}

  // 1. 排除优先：合并全局 + 当前奖项排除名单
  const excludeIds = new Set([...(excludeMap['global'] ?? []), ...(excludeMap[prize.id] ?? [])])
  const candidatePool = pool.filter((p) => !excludeIds.has(p.id))

  // 2. 前置校验（不进入采样层兜底）
  if (prize.count <= 0) throw new Error('奖项抽取数量必须大于 0')
  if (candidatePool.length < prize.count) {
    throw new Error(
      `有效候选人数不足：需要 ${prize.count} 人，当前仅 ${candidatePool.length} 人`,
    )
  }

  // 3. 必中：只从排除后的候选池中取，且不超过奖项名额
  const fixedIds = new Set(fixedMap[prize.id] ?? [])
  const takeFixed = candidatePool.filter((p) => fixedIds.has(p.id)).slice(0, prize.count)
  const fixedSet = new Set(takeFixed.map((p) => p.id))

  // 4. 剩余名额
  const remainCount = prize.count - takeFixed.length
  const remainingPool = candidatePool.filter((p) => !fixedSet.has(p.id))

  // 5. 采样分支明确
  const randomWinners =
    remainCount > 0
      ? settings.weightedMode
        ? weightedSample(remainingPool, remainCount)
        : unbiasedSample(remainingPool, remainCount)
      : []

  // 6. 合并 + 标记 + Fisher-Yates 洗牌（避免暴露必中顺序）
  const winners: Winner[] = [
    ...takeFixed.map((p) => ({ ...p, isFixed: true })),
    ...randomWinners.map((p) => ({ ...p, isFixed: false })),
  ]
  fisherYatesShuffle(winners)

  return {
    prizeId: prize.id,
    prizeName: prize.name,
    winners,
    timestamp: Date.now(),
  }
}

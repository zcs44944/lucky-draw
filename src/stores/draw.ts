import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import type { DrawResult, Participant, Prize } from '@/types'
import { drawOnePrize } from '@/utils/drawCore'
import { randomInt } from '@/composables/useRandom'
import { useParticipantStore } from '@/stores/participant'
import { usePrizeStore } from '@/stores/prize'
import { useDrawHistoryStore } from '@/stores/drawHistory'
import { useSettingsStore } from '@/stores/settings'

export type DrawPhase = 'idle' | 'rolling' | 'revealing' | 'gap' | 'finished'

export interface RunHooks {
  onTick?: () => void
  onWinnerReveal?: (winner: Participant, prize: Prize) => void
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => window.setTimeout(resolve, ms))
}

export const useDrawStore = defineStore('draw', () => {
  /** 全局唯一内存级状态锁，不持久化，刷新后自动释放 */
  const isDrawing = ref(false)
  const phase = ref<DrawPhase>('idle')
  const currentPrize = ref<Prize | null>(null)
  const currentResult = ref<DrawResult | null>(null)
  /** 当前已逐个揭晓的中奖者数量 */
  const revealedCount = ref(0)
  /** 本次完整连抽的全部结果（按奖项排名） */
  const runResults = ref<DrawResult[]>([])
  /** 当前滚动展示用的真实名单 */
  const rollingPool = ref<Participant[]>([])
  const rollingNames = ref<string[]>([])
  const errorMessage = ref('')

  const participantStore = useParticipantStore()
  const prizeStore = usePrizeStore()
  const historyStore = useDrawHistoryStore()
  const settingsStore = useSettingsStore()

  const displayedWinners = computed(() => currentResult.value?.winners.slice(0, revealedCount.value) ?? [])

  function poolForPrize(): Participant[] {
    const source = participantStore.items
    if (!settingsStore.settings.noRepeat) return [...source]
    const wonIds = new Set(historyStore.items.flatMap((e) => e.winners.map((w) => w.id)))
    return source.filter((p) => !wonIds.has(p.id))
  }

  /** 简洁可靠的前置校验：累计需求人数不超过可用人数（开启每人最多中奖一次时） */
  function precheck(): string | null {
    if (isDrawing.value) return '抽奖进行中，请勿重复点击或刷新页面'
    if (prizeStore.sorted.length === 0) return '请先在设置中添加奖项'
    if (participantStore.items.length === 0) return '请先在设置中导入人员名单'
    const totalNeed = prizeStore.sorted.reduce((sum, p) => sum + p.count, 0)
    if (settingsStore.settings.noRepeat) {
      const alreadyWon = new Set(historyStore.items.flatMap((e) => e.winners.map((w) => w.id)))
      const available = participantStore.items.filter((p) => !alreadyWon.has(p.id)).length
      if (totalNeed > available) {
        return `全部奖项共需 ${totalNeed} 人次，当前可用 ${available} 人；请增加名单、减少奖项人数，或关闭「每人最多中奖一次」`
      }
    }
    for (const prize of prizeStore.sorted) {
      if (prize.count <= 0) return `「${prize.name}」抽取人数必须大于 0`
    }
    return null
  }

  async function animateRolling(pool: Participant[], durationMs: number, onTick?: () => void): Promise<void> {
    const lanes = Math.min(10, Math.max(4, pool.length))
    const pickNames = () =>
      Array.from({ length: lanes }, () => pool[randomInt(pool.length)].name)
    rollingPool.value = pool
    rollingNames.value = pickNames()
    phase.value = 'rolling'
    const timer = window.setInterval(() => {
      rollingNames.value = pickNames()
      onTick?.()
    }, 75)
    await sleep(durationMs)
    window.clearInterval(timer)
  }

  /** 一键自动连抽全部奖项：按奖项排名滚动 → 逐个揭晓 → 下一奖项 */
  async function runAll(hooks: RunHooks = {}): Promise<DrawResult[]> {
    const error = precheck()
    if (error) {
      errorMessage.value = error
      throw new Error(error)
    }
    errorMessage.value = ''
    isDrawing.value = true
    runResults.value = []
    currentResult.value = null
    revealedCount.value = 0

    try {
      for (const prize of prizeStore.sorted) {
        currentPrize.value = prize
        currentResult.value = null
        revealedCount.value = 0
        const pool = poolForPrize()
        const result = drawOnePrize(pool, prize, settingsStore.settings)

        await animateRolling(pool, settingsStore.settings.rollingDurationMs, hooks.onTick)

        phase.value = 'revealing'
        currentResult.value = result
        revealedCount.value = 0
        for (const winner of result.winners) {
          revealedCount.value++
          hooks.onWinnerReveal?.(winner, prize)
          await sleep(settingsStore.settings.revealIntervalMs)
        }

        historyStore.add(result, prize, settingsStore.settings.activityName)
        runResults.value.push(result)
        if (settingsStore.settings.noRepeat) {
          const wonIds = new Set(result.winners.map((w) => w.id))
          participantStore.replaceAll(participantStore.items.filter((p) => !wonIds.has(p.id)))
        }

        phase.value = 'gap'
        await sleep(settingsStore.settings.prizeGapMs)
      }
      phase.value = 'finished'
      return runResults.value
    } finally {
      isDrawing.value = false
    }
  }

  function clearRun(): void {
    phase.value = 'idle'
    currentPrize.value = null
    currentResult.value = null
    revealedCount.value = 0
    runResults.value = []
    rollingNames.value = []
    errorMessage.value = ''
  }

  function reset(): void {
    isDrawing.value = false
    clearRun()
  }

  return {
    isDrawing,
    phase,
    currentPrize,
    currentResult,
    displayedWinners,
    revealedCount,
    runResults,
    rollingPool,
    rollingNames,
    errorMessage,
    precheck,
    runAll,
    clearRun,
    reset,
  }
})

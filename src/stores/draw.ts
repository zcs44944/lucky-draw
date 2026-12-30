import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import type { DrawResult, Participant, Prize } from '@/types'
import { drawOnePrize } from '@/utils/drawCore'
import { useParticipantStore } from '@/stores/participant'
import { usePrizeStore } from '@/stores/prize'
import { useDrawHistoryStore } from '@/stores/drawHistory'
import { useSettingsStore } from '@/stores/settings'

export type DrawPhase = 'idle' | 'rolling' | 'revealing' | 'paused' | 'finished'
export type PauseKind = 'winner' | 'prize'

export const SPOTLIGHT_MS = 380
export const FLIGHT_MS = 560

/** 同一奖项内继续下一位前的冲刺滚动时长：保留悬念但比整轮首次滚动更紧凑 */
export function burstDurationMs(rollingDurationMs: number): number {
  return Math.round(Math.min(2200, Math.max(900, rollingDurationMs * 0.5)))
}

export interface RunHooks {
  onTick?: () => void
  onSpotlight?: (winner: Participant, prize: Prize) => void
  onWinnerReveal?: (winner: Participant, prize: Prize) => void
}

class RunCancelledError extends Error {
  constructor() {
    super('抽奖已重置')
  }
}

export const useDrawStore = defineStore('draw', () => {
  /** 全局唯一内存级状态锁，不持久化，刷新后自动释放；暂停等待继续期间仍为 true */
  const isDrawing = ref(false)
  const phase = ref<DrawPhase>('idle')
  /** 暂停原因：winner = 同一奖项内等下一位；prize = 本奖项已抽完等下一奖项/总榜 */
  const pauseKind = ref<PauseKind | null>(null)
  const currentPrize = ref<Prize | null>(null)
  const currentResult = ref<DrawResult | null>(null)
  const revealedCount = ref(0)
  /** 正在圈内金色锁定、尚未落位成卡的名字 id（此时右侧卡片仍不显示名字） */
  const spotlightId = ref<string | null>(null)
  /** 触发光牌从圈内飞出的信号，seq 递增保证每次都能触发组件动画 */
  const launchSignal = ref<{ id: string; index: number; seq: number } | null>(null)
  /** 本次连抽的全部结果（按奖项排名） */
  const runResults = ref<DrawResult[]>([])
  /** 当前奖项的真实候选池，圈内碰撞的所有名字均来自这里 */
  const rollingPool = ref<Participant[]>([])
  const errorMessage = ref('')

  const participantStore = useParticipantStore()
  const prizeStore = usePrizeStore()
  const historyStore = useDrawHistoryStore()
  const settingsStore = useSettingsStore()

  const displayedWinners = computed(() => currentResult.value?.winners.slice(0, revealedCount.value) ?? [])
  const canContinue = computed(() => isDrawing.value && phase.value === 'paused' && pauseResolver !== null)

  let runToken = 0
  let launchSeq = 0
  let pauseResolver: (() => void) | null = null
  let cancelSleep: (() => void) | null = null

  function poolForPrize(): Participant[] {
    const source = participantStore.items
    if (!settingsStore.settings.noRepeat) return [...source]
    const wonIds = new Set(historyStore.items.flatMap((e) => e.winners.map((w) => w.id)))
    runResults.value.forEach((e) => e.winners.forEach((w) => wonIds.add(w.id)))
    return source.filter((p) => !wonIds.has(p.id))
  }

  /** 前置校验：开启「每人最多中奖一次」时累计需求不能超过剩余可用人数 */
  function precheck(): string | null {
    if (isDrawing.value) return '抽奖进行中，请勿重复点击或刷新页面'
    if (prizeStore.sorted.length === 0) return '请先在设置中添加奖项'
    if (participantStore.items.length === 0) return '请先在设置中导入人员名单'
    for (const prize of prizeStore.sorted) {
      if (prize.count <= 0) return `「${prize.name}」抽取人数必须大于 0`
    }
    if (settingsStore.settings.noRepeat) {
      const alreadyWon = new Set(historyStore.items.flatMap((e) => e.winners.map((w) => w.id)))
      const available = participantStore.items.filter((p) => !alreadyWon.has(p.id)).length
      const totalNeed = prizeStore.sorted.reduce((sum, p) => sum + p.count, 0)
      if (totalNeed > available) {
        return `可抽名额不足：剩余可用 ${available} 人，奖项共需 ${totalNeed} 人次`
      }
    }
    return null
  }

  function sleep(ms: number, token: number): Promise<void> {
    if (ms <= 0) return Promise.resolve()
    return new Promise((resolve, reject) => {
      const timer = window.setTimeout(() => {
        cancelSleep = null
        if (token !== runToken) reject(new RunCancelledError())
        else resolve()
      }, ms)
      cancelSleep = () => {
        window.clearTimeout(timer)
        cancelSleep = null
        reject(new RunCancelledError())
      }
    })
  }

  function waitForContinue(kind: PauseKind, token: number): Promise<void> {
    phase.value = 'paused'
    pauseKind.value = kind
    return new Promise((resolve, reject) => {
      pauseResolver = () => {
        if (token !== runToken) reject(new RunCancelledError())
        else resolve()
      }
    })
  }

  /** 主持人点击「继续抽奖」或按空格：只解除当前这一次暂停，绝不一次放完所有奖项 */
  function continueDraw(): boolean {
    if (!canContinue.value || !pauseResolver) return false
    const release = pauseResolver
    pauseResolver = null
    release()
    return true
  }

  function abortPending(): void {
    runToken++
    cancelSleep?.()
    const release = pauseResolver
    pauseResolver = null
    release?.()
  }

  /**
   * 主持人控场状态机：
   * 滚动碰撞 → 逐个弹出（按 pauseBetweenWinners 决定是否等待）→ 本奖项完成必暂停 → 下一奖项
   */
  async function runAll(hooks: RunHooks = {}): Promise<DrawResult[]> {
    const error = precheck()
    if (error) {
      errorMessage.value = error
      throw new Error(error)
    }
    abortPending()
    const token = runToken
    errorMessage.value = ''
    isDrawing.value = true
    runResults.value = []
    currentResult.value = null
    revealedCount.value = 0
    pauseKind.value = null

    try {
      for (const prize of prizeStore.sorted) {
        if (token !== runToken) throw new RunCancelledError()
        currentPrize.value = prize
        currentResult.value = null
        revealedCount.value = 0
        pauseKind.value = null

        const pool = poolForPrize()
        const result = drawOnePrize(pool, prize, settingsStore.settings)
        rollingPool.value = pool
        spotlightId.value = null
        launchSignal.value = null

        const rollFor = async (rollMs: number) => {
          phase.value = 'rolling'
          const tickStep = 120
          let elapsed = 0
          while (elapsed < rollMs) {
            const step = Math.min(tickStep, rollMs - elapsed)
            await sleep(step, token)
            elapsed += step
            hooks.onTick?.()
          }
        }

        // 首次滚动：全员高速碰撞
        await rollFor(settingsStore.settings.rollingDurationMs)
        currentResult.value = result

        for (let i = 0; i < result.winners.length; i++) {
          if (i > 0) {
            if (settingsStore.settings.pauseBetweenWinners) {
              await waitForContinue('winner', token)
            } else {
              await sleep(settingsStore.settings.revealIntervalMs, token)
            }
          }
          if (token !== runToken) throw new RunCancelledError()
          const winner = result.winners[i]
          if (!winner) continue

          // 后续每位（无论手动继续还是自动间隔）都先做一次冲刺滚动，不直接蹦名字
          if (i > 0) await rollFor(burstDurationMs(settingsStore.settings.rollingDurationMs))

          // 1. 先在圈内金色点亮唯一中奖者，营造锁定悬念
          phase.value = 'revealing'
          pauseKind.value = null
          spotlightId.value = winner.id
          hooks.onSpotlight?.(winner, prize)
          await sleep(SPOTLIGHT_MS, token)

          // 2. 光牌从圈中该名字实时位置飞出，同时圈内移除该名字
          launchSeq += 1
          launchSignal.value = { id: winner.id, index: i, seq: launchSeq }
          await sleep(FLIGHT_MS, token)

          // 3. 光牌抵达席位瞬间才弹出右侧中奖大卡
          revealedCount.value = i + 1
          spotlightId.value = null
          hooks.onWinnerReveal?.(winner, prize)
        }
        spotlightId.value = null

        // 每个奖项完整抽完立即写入历史，下一奖项 poolForPrize 会自动排除已中奖者
        historyStore.add(result, prize, settingsStore.settings.activityName)
        runResults.value.push(result)

        // 每个奖项抽完一律暂停（包括最后一个奖项，方便大屏定格给主持人串词，再进总榜）
        await waitForContinue('prize', token)
      }
      phase.value = 'finished'
      pauseKind.value = null
      return runResults.value
    } catch (error) {
      if (error instanceof RunCancelledError) return runResults.value
      errorMessage.value = error instanceof Error ? error.message : '抽奖失败'
      phase.value = 'idle'
      throw error
    } finally {
      if (token === runToken) {
        isDrawing.value = false
        pauseResolver = null
        cancelSleep = null
        pauseKind.value = null
      }
    }
  }

  function clearRun(): void {
    abortPending()
    isDrawing.value = false
    phase.value = 'idle'
    pauseKind.value = null
    currentPrize.value = null
    currentResult.value = null
    revealedCount.value = 0
    spotlightId.value = null
    launchSignal.value = null
    runResults.value = []
    rollingPool.value = []
    errorMessage.value = ''
  }

  function reset(): void {
    clearRun()
  }

  return {
    isDrawing,
    phase,
    pauseKind,
    currentPrize,
    currentResult,
    displayedWinners,
    revealedCount,
    spotlightId,
    launchSignal,
    runResults,
    rollingPool,
    errorMessage,
    canContinue,
    precheck,
    runAll,
    continueDraw,
    clearRun,
    reset,
  }
})

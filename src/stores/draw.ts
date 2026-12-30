import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import type { DrawResult, HistoryEntry, Participant, Prize, RevealMode } from '@/types'
import { drawOnePrize } from '@/utils/drawCore'
import { randomInt } from '@/composables/useRandom'
import { useParticipantStore } from '@/stores/participant'
import { usePrizeStore } from '@/stores/prize'
import { useDrawHistoryStore } from '@/stores/drawHistory'
import { useSettingsStore } from '@/stores/settings'

const ROLL_INTERVAL_MS = 65
const ROLL_DURATION_MS = 1600

export const useDrawStore = defineStore('draw', () => {
  /** 全局唯一「抽奖进行中」状态锁；内存级，不持久化，刷新页面自动释放 */
  const isDrawing = ref(false)
  const phase = ref<'idle' | 'rolling' | 'revealed'>('idle')
  const rollingText = ref('')
  const currentResult = ref<DrawResult | null>(null)
  const revealMode = ref<RevealMode>('simultaneous')
  const errorMessage = ref('')

  const participantStore = useParticipantStore()
  const prizeStore = usePrizeStore()
  const historyStore = useDrawHistoryStore()
  const settingsStore = useSettingsStore()

  /** 单奖项开关与全局开关任一开启即启用不重复中奖 */
  function shouldNoRepeat(prize: Prize): boolean {
    return settingsStore.settings.globalNoRepeat || prize.noRepeat
  }

  function candidatePool(prize: Prize): Participant[] {
    const source = participantStore.items
    if (!shouldNoRepeat(prize)) return [...source]
    const wonIds = new Set(historyStore.items.flatMap((e) => e.winners.map((w) => w.id)))
    return source.filter((p) => !wonIds.has(p.id))
  }

  async function animateRoll(
    pool: readonly Participant[],
    durationMs = ROLL_DURATION_MS,
    onTick?: () => void,
  ): Promise<void> {
    phase.value = 'rolling'
    rollingText.value = pool.length > 0 ? pool[randomInt(pool.length)].name : '...'
    await new Promise<void>((resolve) => {
      const timer = window.setInterval(() => {
        if (pool.length > 0) rollingText.value = pool[randomInt(pool.length)].name
        onTick?.()
      }, ROLL_INTERVAL_MS)
      window.setTimeout(() => {
        window.clearInterval(timer)
        resolve()
      }, durationMs)
    })
  }

  /** 前置边界校验，供 UI 预检并显示提示 */
  function validate(prize: Prize): string | null {
    if (isDrawing.value) return '抽奖进行中，请勿重复触发；请勿刷新页面'
    if (prize.count <= 0) return '奖项抽取数量必须大于 0'
    const pool = candidatePool(prize)
    const excludes = settingsStore.settings.enableAdmin
      ? new Set([
          ...(settingsStore.settings.excludeMap['global'] ?? []),
          ...(settingsStore.settings.excludeMap[prize.id] ?? []),
        ])
      : new Set<string>()
    const effective = pool.filter((p) => !excludes.has(p.id))
    if (effective.length < prize.count) {
      return `有效候选人数不足：需要 ${prize.count} 人，当前仅 ${effective.length} 人`
    }
    return null
  }

  async function executeDraw(prize: Prize, onTick?: () => void): Promise<DrawResult> {
    const validationError = validate(prize)
    if (validationError) {
      errorMessage.value = validationError
      throw new Error(validationError)
    }
    errorMessage.value = ''
    const pool = candidatePool(prize)
    // 结果在动画前由纯函数一次性决定，动画仅用于展示
    const result = drawOnePrize(pool, prize, settingsStore.settings)
    isDrawing.value = true
    try {
      await animateRoll(pool, ROLL_DURATION_MS, onTick)
      currentResult.value = result
      phase.value = 'revealed'
      historyStore.add(result, prize, settingsStore.settings.activityName)
      if (shouldNoRepeat(prize)) {
        const winnerIds = new Set(result.winners.map((w) => w.id))
        participantStore.replaceAll(participantStore.items.filter((p) => !winnerIds.has(p.id)))
      }
      return result
    } finally {
      isDrawing.value = false
    }
  }

  /** 单条历史重放：使用已存结果，不重新随机、不写历史、不改名单 */
  async function replay(entry: HistoryEntry): Promise<void> {
    if (isDrawing.value) return
    isDrawing.value = true
    try {
      const displayPool: Participant[] = entry.winners.map((w) => ({
        id: w.id,
        name: w.name,
        ...(w.department ? { department: w.department } : {}),
        ...(w.employeeId ? { employeeId: w.employeeId } : {}),
      }))
      await animateRoll(displayPool, 1100)
      currentResult.value = {
        prizeId: entry.prizeId,
        prizeName: entry.prizeName,
        winners: entry.winners,
        timestamp: entry.timestamp,
      }
      phase.value = 'revealed'
    } finally {
      isDrawing.value = false
    }
  }

  function setRevealMode(mode: RevealMode): void {
    revealMode.value = mode
  }

  function clearCurrent(): void {
    currentResult.value = null
    phase.value = 'idle'
    rollingText.value = ''
    errorMessage.value = ''
  }

  function reset(): void {
    isDrawing.value = false
    phase.value = 'idle'
    rollingText.value = ''
    currentResult.value = null
    errorMessage.value = ''
  }

  const currentPrize = computed(() =>
    prizeStore.sorted.find((p) => p.id === currentResult.value?.prizeId) ?? null,
  )

  return {
    isDrawing,
    phase,
    rollingText,
    currentResult,
    currentPrize,
    revealMode,
    errorMessage,
    validate,
    executeDraw,
    replay,
    setRevealMode,
    clearCurrent,
    reset,
  }
})

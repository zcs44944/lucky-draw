import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { useDrawStore } from '@/stores/draw'
import { useParticipantStore } from '@/stores/participant'
import { usePrizeStore } from '@/stores/prize'
import { useSettingsStore } from '@/stores/settings'
import { useDrawHistoryStore } from '@/stores/drawHistory'
import { DEFAULT_SETTINGS, migrateSettings } from '@/utils/validator'

function setupStores(counts: number[], pauseBetweenWinners: boolean) {
  const participantStore = useParticipantStore()
  const prizeStore = usePrizeStore()
  const settingsStore = useSettingsStore()
  for (let i = 1; i <= 12; i++) participantStore.add({ name: `测试员工${i}` })
  counts.forEach((count, i) => {
    const names = ['一等奖', '二等奖', '三等奖']
    prizeStore.add({ name: names[i] ?? `奖项${i + 1}`, description: '', count, order: i })
  })
  settingsStore.update({
    rollingDurationMs: 600,
    revealIntervalMs: 400,
    pauseBetweenWinners,
    noRepeat: true,
    enableFixed: false,
  })
  return { participantStore, prizeStore, settingsStore, historyStore: useDrawHistoryStore() }
}

describe('主持人控场状态机', () => {
  beforeEach(() => {
    localStorage.clear()
    setActivePinia(createPinia())
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('奖项之间必停，奖项内开关开启时每出一位都等继续，且不删原始名单', async () => {
    const { participantStore } = setupStores([1, 3], true)
    const drawStore = useDrawStore()
    const revealed: string[] = []
    const promise = drawStore.runAll({ onWinnerReveal: (w) => revealed.push(w.name) })

    // 一等奖（1 人）滚动结束 → 立即弹出并进入奖项间暂停
    await vi.advanceTimersByTimeAsync(600)
    expect(drawStore.currentPrize?.name).toBe('一等奖')
    expect(drawStore.phase).toBe('paused')
    expect(drawStore.pauseKind).toBe('prize')
    expect(drawStore.revealedCount).toBe(1)
    expect(drawStore.runResults).toHaveLength(1)
    expect(drawStore.isDrawing).toBe(true)

    // 再过多久也不会自动开始二等奖
    await vi.advanceTimersByTimeAsync(10000)
    expect(drawStore.currentPrize?.name).toBe('一等奖')
    expect(drawStore.revealedCount).toBe(1)

    // 按下继续 → 二等奖开始滚动，抽完第 1 人后暂停
    expect(drawStore.continueDraw()).toBe(true)
    await vi.advanceTimersByTimeAsync(0)
    expect(drawStore.phase).toBe('rolling')
    expect(drawStore.currentPrize?.name).toBe('二等奖')
    await vi.advanceTimersByTimeAsync(600)
    expect(drawStore.phase).toBe('paused')
    expect(drawStore.pauseKind).toBe('winner')
    expect(drawStore.revealedCount).toBe(1)

    // 奖项内暂停期间不会自动弹出第 2 人
    await vi.advanceTimersByTimeAsync(10000)
    expect(drawStore.revealedCount).toBe(1)

    // 每按一次只出一人
    drawStore.continueDraw()
    await vi.advanceTimersByTimeAsync(0)
    expect(drawStore.revealedCount).toBe(2)
    expect(drawStore.pauseKind).toBe('winner')

    drawStore.continueDraw()
    await vi.advanceTimersByTimeAsync(0)
    expect(drawStore.revealedCount).toBe(3)
    expect(drawStore.phase).toBe('paused')
    expect(drawStore.pauseKind).toBe('prize')

    // 最后一个奖项也定格等待，主持人确认后才进总榜
    drawStore.continueDraw()
    await vi.advanceTimersByTimeAsync(0)
    await promise
    expect(drawStore.phase).toBe('finished')
    expect(drawStore.isDrawing).toBe(false)
    expect(revealed).toHaveLength(4)
    expect(new Set(revealed).size).toBe(4)
    expect(participantStore.items).toHaveLength(12)
  })

  it('奖项内开关关闭时按间隔自动接连弹出，但奖项抽完仍暂停等主持人', async () => {
    setupStores([3], false)
    const drawStore = useDrawStore()
    const promise = drawStore.runAll()

    await vi.advanceTimersByTimeAsync(600)
    expect(drawStore.revealedCount).toBe(1)
    expect(drawStore.phase).toBe('revealing')

    await vi.advanceTimersByTimeAsync(400)
    expect(drawStore.revealedCount).toBe(2)
    expect(drawStore.phase).toBe('revealing')

    await vi.advanceTimersByTimeAsync(400)
    expect(drawStore.revealedCount).toBe(3)
    expect(drawStore.phase).toBe('paused')
    expect(drawStore.pauseKind).toBe('prize')

    drawStore.continueDraw()
    await promise
    expect(drawStore.phase).toBe('finished')
    expect(drawStore.isDrawing).toBe(false)
  })

  it('重置会立即中止正在暂停的任务，不残留锁也不篡改名单', async () => {
    const { participantStore } = setupStores([2], true)
    const drawStore = useDrawStore()
    const promise = drawStore.runAll()
    await vi.advanceTimersByTimeAsync(600)
    expect(drawStore.phase).toBe('paused')

    drawStore.clearRun()
    await promise
    await vi.advanceTimersByTimeAsync(5000)
    expect(drawStore.phase).toBe('idle')
    expect(drawStore.isDrawing).toBe(false)
    expect(participantStore.items).toHaveLength(12)
  })
})

describe('旧配置迁移', () => {
  it('缺少新开关时补默认值 true，已存在的时间参数不丢失', () => {
    const old = { ...DEFAULT_SETTINGS, rollingDurationMs: 5200, revealIntervalMs: 1800 } as Record<string, unknown>
    delete old.pauseBetweenWinners
    const migrated = migrateSettings(old)
    expect(migrated.pauseBetweenWinners).toBe(true)
    expect(migrated.rollingDurationMs).toBe(5200)
    expect(migrated.revealIntervalMs).toBe(1800)
    expect(migrateSettings({ pauseBetweenWinners: false }).pauseBetweenWinners).toBe(false)
  })
})

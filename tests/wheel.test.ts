import { beforeEach, describe, expect, it } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { useWheelStore } from '@/stores/wheel'
import {
  buildWheelSlices,
  computeTargetRotation,
  landedSliceIndex,
  pickWheelIndex,
  stepPointerPhysics,
  wheelEase,
} from '@/utils/wheelCore'
import type { WheelGift } from '@/types'

function gifts(): WheelGift[] {
  return [
    { id: 'a', name: '耳机', emoji: '🎧', total: 3, remaining: 3 },
    { id: 'b', name: '杯子', emoji: '☕', total: 2, remaining: 1 },
    { id: 'c', name: '清空奖', emoji: '🎁', total: 1, remaining: 0 },
  ]
}

describe('幸运大转盘纯函数', () => {
  it('份数即格数，库存为 0 不上盘，谢谢参与只占额外 1 格', () => {
    const withThanks = buildWheelSlices(gifts(), { showThanks: true })
    expect(withThanks).toHaveLength(5) // 3 + 1 + 1 谢谢参与
    expect(withThanks.filter((s) => s.giftId === 'a')).toHaveLength(3)
    expect(withThanks.filter((s) => s.giftId === 'b')).toHaveLength(1)
    expect(withThanks.some((s) => s.giftId === 'c')).toBe(false)
    expect(withThanks.filter((s) => s.giftId === null)).toHaveLength(1)

    const noThanks = buildWheelSlices(gifts(), { showThanks: false })
    expect(noThanks).toHaveLength(4)
  })

  it('无礼物时仍兜底一个谢谢参与扇区，索引抽取在合法范围内', () => {
    const slices = buildWheelSlices([], { showThanks: false })
    expect(slices).toHaveLength(1)
    for (let i = 0; i < 50; i++) {
      const idx = pickWheelIndex(5)
      expect(idx).toBeGreaterThanOrEqual(0)
      expect(idx).toBeLessThan(5)
    }
    expect(() => pickWheelIndex(0)).toThrow()
  })

  it('旋转目标角度停稳后一定落在指定中奖扇区（含停点微偏）', () => {
    for (const count of [1, 2, 5, 9, 17]) {
      for (let i = 0; i < count; i++) {
        for (const jitter of [-0.24, 0, 0.24]) {
          const target = computeTargetRotation(1234.5, i, count, 6, jitter)
          expect(landedSliceIndex(target, count)).toBe(i)
          expect(target).toBeGreaterThan(1234.5 + 6 * 360 - 360)
        }
      }
    }
  })
})

describe('转盘独立数据仓库', () => {
  beforeEach(() => {
    localStorage.clear()
    setActivePinia(createPinia())
  })

  it('首次载入注入默认礼物，清空后刷新不再重复注入', () => {
    const store = useWheelStore()
    store.load()
    expect(store.gifts.length).toBeGreaterThan(0)
    store.clearAll()
    setActivePinia(createPinia())
    const fresh = useWheelStore()
    fresh.load()
    expect(fresh.gifts).toHaveLength(0)
  })

  it('抽中礼物扣减剩余库存并记档，上台人仅在开关开启时记录', () => {
    const store = useWheelStore()
    store.load()
    store.clearAll()
    store.addGift({ name: '机械键盘', emoji: '⌨️', total: 2 })
    store.updateSettings({ recordPlayer: false })
    const slice = buildWheelSlices(store.gifts, { showThanks: false })[0]

    const r1 = store.commitResult(slice, '张三')
    expect(r1.playerName).toBeUndefined()
    expect(store.gifts[0].remaining).toBe(1)

    store.updateSettings({ recordPlayer: true })
    const r2 = store.commitResult(slice, '李四')
    expect(r2.playerName).toBe('李四')
    expect(store.gifts[0].remaining).toBe(0)

    // 库存为 0 再抽同一扇区报错保护
    expect(() => store.commitResult(slice, '王五')).toThrow()
    expect(store.history).toHaveLength(2)

    store.refillStock()
    expect(store.gifts[0].remaining).toBe(2)
    store.resetStockAndHistory()
    expect(store.history).toHaveLength(0)
  })
})

describe('转盘缓动与指针物理', () => {
  it('缓动曲线端点准确且单调递增', () => {
    expect(wheelEase(0)).toBe(0)
    expect(wheelEase(1)).toBe(1)
    let prev = 0
    for (let i = 1; i <= 100; i++) {
      const v = wheelEase(i / 100)
      expect(v).toBeGreaterThanOrEqual(prev)
      prev = v
    }
  })

  it('指针只随拨柱冲量摆动，转盘停稳后自动回弹归零不空抖', () => {
    // 高速时每帧都有拨柱经过：摆角明显放大
    let fast = { angleDeg: 0, velocityDeg: 0 }
    let fastPeak = 0
    for (let i = 0; i < 30; i++) {
      fast = stepPointerPhysics(fast, 1, 2400, 1 / 60)
      fastPeak = Math.max(fastPeak, Math.abs(fast.angleDeg))
    }
    expect(fastPeak).toBeGreaterThan(12)

    // 低速时拨动峰值远小于高速
    let slow = { angleDeg: 0, velocityDeg: 0 }
    let slowPeak = 0
    for (let i = 0; i < 30; i++) {
      slow = stepPointerPhysics(slow, 1, 120, 1 / 60)
      slowPeak = Math.max(slowPeak, Math.abs(slow.angleDeg))
    }
    expect(slowPeak).toBeLessThan(fastPeak / 2)

    // 转盘完全停下后（omega = 0，无拨柱），2 秒内回到 0 并保持
    let state = fast
    for (let i = 0; i < 120; i++) state = stepPointerPhysics(state, 0, 0, 1 / 60)
    expect(state).toEqual({ angleDeg: 0, velocityDeg: 0 })
  })
})

describe('奖池抽空保护', () => {
  beforeEach(() => {
    localStorage.clear()
    setActivePinia(createPinia())
  })

  it('奖池抽空后拒绝再产生任何记录，即使抽到谢谢参与扇区', () => {
    const store = useWheelStore()
    store.load()
    store.clearAll()
    store.addGift({ name: '唯一礼物', emoji: '🎁', total: 1 })
    store.updateSettings({ showThanks: true })
    const slices = buildWheelSlices(store.gifts, { showThanks: true })
    const giftSlice = slices.find((s) => s.giftId !== null)
    const thanksSlice = slices.find((s) => s.giftId === null)
    expect(giftSlice).toBeTruthy()
    expect(thanksSlice).toBeTruthy()

    store.commitResult(giftSlice!)
    expect(store.totalRemaining).toBe(0)
    expect(store.history).toHaveLength(1)

    expect(() => store.commitResult(thanksSlice!)).toThrow()
    expect(store.history).toHaveLength(1)

    store.refillStock()
    expect(store.totalRemaining).toBe(1)
    expect(() => store.commitResult(thanksSlice!)).not.toThrow()
    expect(store.history).toHaveLength(2)
  })
})

describe('谢谢参与格数配置', () => {
  beforeEach(() => {
    localStorage.clear()
    setActivePinia(createPinia())
  })

  it('设置几个就在转盘上出现几个谢谢参与格，关闭后全部移除', () => {
    const store = useWheelStore()
    store.load()
    store.clearAll()
    store.addGift({ name: '耳机', emoji: '🎧', total: 2 })
    store.addGift({ name: '杯子', emoji: '☕', total: 1 })

    store.updateSettings({ showThanks: true, thanksCount: 3 })
    const slices = buildWheelSlices(store.gifts, store.settings)
    const thanks = slices.filter((s) => s.giftId === null)
    expect(slices).toHaveLength(6) // 3 格礼物 + 3 格谢谢参与
    expect(thanks).toHaveLength(3)
    expect(new Set(thanks.map((s) => s.key)).size).toBe(3)
    expect(thanks.every((s) => s.label === '谢谢参与')).toBe(true)

    // 每格概率相等：转盘总格数 = 礼物格 + 谢谢参与格
    store.updateSettings({ thanksCount: 1 })
    expect(buildWheelSlices(store.gifts, store.settings)).toHaveLength(4)

    store.updateSettings({ showThanks: false })
    const noThanks = buildWheelSlices(store.gifts, store.settings)
    expect(noThanks.some((s) => s.giftId === null)).toBe(false)
    expect(noThanks).toHaveLength(3)
  })

  it('旧配置缺少 thanksCount 时自动补默认 1 格', () => {
    localStorage.setItem(
      'luckydraw:wheel-settings',
      JSON.stringify({ spinDurationMs: 4500, showThanks: true, recordPlayer: false }),
    )
    const store = useWheelStore()
    store.load()
    expect(store.settings.thanksCount).toBe(1)
  })
})

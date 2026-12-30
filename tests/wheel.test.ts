import { beforeEach, describe, expect, it } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { useWheelStore } from '@/stores/wheel'
import { buildWheelSlices, computeTargetRotation, landedSliceIndex, pickWheelIndex } from '@/utils/wheelCore'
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

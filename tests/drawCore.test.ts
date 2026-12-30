import { describe, expect, it } from 'vitest'
import { drawOnePrize } from '@/utils/drawCore'
import { DEFAULT_SETTINGS } from '@/utils/validator'
import type { AppSettings, Participant, Prize } from '@/types'

const pool: Participant[] = [
  { id: 'p1', name: '张三', department: '研发' },
  { id: 'p2', name: '李四', department: '产品' },
  { id: 'p3', name: '王五', department: '设计', weight: 3 },
  { id: 'p4', name: '赵六', department: '运营' },
  { id: 'p5', name: '钱七', department: '研发' },
]

const prize: Prize = {
  id: 'prize-1',
  name: '一等奖',
  description: '笔记本电脑',
  count: 2,
  order: 1,
  noRepeat: false,
}

const settings = (overrides: Partial<AppSettings> = {}): AppSettings => ({
  ...DEFAULT_SETTINGS,
  ...overrides,
})

describe('drawOnePrize', () => {
  it('9. 候选池为空 → 抛错', () => {
    expect(() => drawOnePrize([], prize, settings())).toThrow(/有效候选人数不足/)
  })

  it('10. 抽取数 > 候选池 → 前置拦截抛错', () => {
    const big = { ...prize, count: 6 }
    expect(() => drawOnePrize(pool, big, settings())).toThrow(/有效候选人数不足/)
    expect(() => drawOnePrize(pool, { ...prize, count: 0 }, settings())).toThrow(/大于 0/)
  })

  it('11. 必中数 > 名额 → 只取前 N 个', () => {
    const result = drawOnePrize(
      pool,
      prize,
      settings({ enableAdmin: true, fixedMap: { 'prize-1': ['p1', 'p2', 'p3'] } }),
    )
    expect(result.winners).toHaveLength(2)
    expect(result.winners.filter((w) => w.isFixed)).toHaveLength(2)
    expect(result.winners.map((w) => w.id).sort()).toEqual(['p1', 'p2'])
  })

  it('12. 必中人员同时在排除名单 → 被排除，无法必中（排除优先）', () => {
    const result = drawOnePrize(
      pool,
      prize,
      settings({
        enableAdmin: true,
        fixedMap: { 'prize-1': ['p1'] },
        excludeMap: { 'prize-1': ['p1'] },
      }),
    )
    expect(result.winners).toHaveLength(2)
    expect(result.winners.every((w) => !w.isFixed)).toBe(true)
    expect(result.winners.some((w) => w.id === 'p1')).toBe(false)
  })

  it('13. enableAdmin=false：fixedMap / excludeMap 完全不生效', () => {
    const cfg = settings({
      enableAdmin: false,
      fixedMap: { 'prize-1': ['p1', 'p2'] },
      excludeMap: { global: ['p3', 'p4', 'p5'] },
    })
    // 多次抽样排除偶发抖动：关闭开关后排除表完全失效，p3/p4/p5 必然会被抽到
    let excludedEverWon = false
    for (let i = 0; i < 50; i++) {
      const result = drawOnePrize(pool, prize, cfg)
      expect(result.winners).toHaveLength(2)
      expect(result.winners.every((w) => !w.isFixed)).toBe(true)
      if (result.winners.some((w) => ['p3', 'p4', 'p5'].includes(w.id))) excludedEverWon = true
    }
    expect(excludedEverWon).toBe(true)
  })

  it('14. weightedMode=false：忽略 weight', () => {
    const single = { ...prize, count: 1 }
    let p3Count = 0
    for (let i = 0; i < 400; i++) {
      const result = drawOnePrize(pool, single, settings({ weightedMode: false }))
      if (result.winners[0].id === 'p3') p3Count++
    }
    // 均匀采样期望 1/5 ≈ 80 次，显著低于加权期望 3/7 ≈ 171 次
    expect(p3Count).toBeLessThan(130)
  })

  it('15. weightedMode=true + enableAdmin=false：加权仍独立生效', () => {
    const single = { ...prize, count: 1 }
    let p3Count = 0
    for (let i = 0; i < 600; i++) {
      const result = drawOnePrize(pool, single, settings({ weightedMode: true, enableAdmin: false }))
      if (result.winners[0].id === 'p3') p3Count++
    }
    // 权重 3 / 总权重 7 ≈ 42.9%，期望约 257 次
    expect(p3Count).toBeGreaterThan(200)
  })

  it('16. 全局排除 + 单奖项排除叠加生效', () => {
    const result = drawOnePrize(
      pool,
      prize,
      settings({ enableAdmin: true, excludeMap: { global: ['p1'], 'prize-1': ['p2'] } }),
    )
    expect(result.winners).toHaveLength(2)
    expect(result.winners.some((w) => ['p1', 'p2'].includes(w.id))).toBe(false)
  })

  it('17. 返回的 winners 数量恒等于 prize.count，isFixed 标记与必中名单一致', () => {
    const result = drawOnePrize(
      pool,
      { ...prize, count: 3 },
      settings({ enableAdmin: true, fixedMap: { 'prize-1': ['p4'] } }),
    )
    expect(result.winners).toHaveLength(3)
    expect(result.winners.filter((w) => w.isFixed).map((w) => w.id)).toEqual(['p4'])
    expect(result.prizeId).toBe(prize.id)
    expect(result.prizeName).toBe(prize.name)
    expect(result.timestamp).toBeTypeOf('number')
  })

  it('18. 入参池对象未被修改（深比较断言）', () => {
    const before = structuredClone(pool)
    drawOnePrize(
      pool,
      prize,
      settings({ enableAdmin: true, fixedMap: { 'prize-1': ['p1'] }, weightedMode: true }),
    )
    expect(pool).toEqual(before)
  })
})

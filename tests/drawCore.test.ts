import { describe, expect, it } from 'vitest'
import { drawOnePrize } from '@/utils/drawCore'
import { DEFAULT_SETTINGS } from '@/utils/validator'
import type { AppSettings, Participant, Prize } from '@/types'

const pool: Participant[] = [
  { id: 'p1', name: '张三', department: '研发部' },
  { id: 'p2', name: '李四', department: '产品部' },
  { id: 'p3', name: '王五', department: '设计部' },
  { id: 'p4', name: '赵六', department: '运营部' },
  { id: 'p5', name: '钱七', department: '研发部' },
]

const prize: Prize = { id: 'prize-1', name: '一等奖', description: '笔记本电脑', count: 2, order: 0 }

const settings = (overrides: Partial<AppSettings> = {}): AppSettings => ({
  ...DEFAULT_SETTINGS,
  ...overrides,
})

describe('drawOnePrize', () => {
  it('候选池为空 → 抛错', () => {
    expect(() => drawOnePrize([], prize, settings())).toThrow(/有效候选人数不足/)
  })

  it('抽取数 > 候选池 → 前置拦截抛错', () => {
    expect(() => drawOnePrize(pool, { ...prize, count: 6 }, settings())).toThrow(/有效候选人数不足/)
    expect(() => drawOnePrize(pool, { ...prize, count: 0 }, settings())).toThrow(/大于 0/)
  })

  it('内定人数 > 名额 → 只取前 N 个', () => {
    const result = drawOnePrize(
      pool,
      prize,
      settings({ enableFixed: true, fixedMap: { 'prize-1': ['p1', 'p2', 'p3'] } }),
    )
    expect(result.winners).toHaveLength(2)
    expect(result.winners.filter((w) => w.isFixed)).toHaveLength(2)
    expect(result.winners.map((w) => w.id).sort()).toEqual(['p1', 'p2'])
  })

  it('enableFixed=false：内定表完全不生效', () => {
    let fixedEverWon = false
    for (let i = 0; i < 50; i++) {
      const result = drawOnePrize(
        pool,
        prize,
        settings({ enableFixed: false, fixedMap: { 'prize-1': ['p1', 'p2'] } }),
      )
      expect(result.winners.every((w) => !w.isFixed)).toBe(true)
      if (result.winners.some((w) => ['p1', 'p2'].includes(w.id))) fixedEverWon = true
    }
    expect(fixedEverWon).toBe(true)
  })

  it('内定指定某人对应某奖项 → 该人必中且标记 isFixed=true', () => {
    const result = drawOnePrize(
      pool,
      prize,
      settings({ enableFixed: true, fixedMap: { 'prize-1': ['p4'] } }),
    )
    expect(result.winners).toHaveLength(2)
    expect(result.winners.filter((w) => w.isFixed).map((w) => w.id)).toEqual(['p4'])
  })

  it('不同奖项的内定名单互不干扰', () => {
    const another = { ...prize, id: 'prize-2', name: '二等奖' }
    const result = drawOnePrize(pool, another, settings({ enableFixed: true, fixedMap: { 'prize-1': ['p1'] } }))
    expect(result.winners.every((w) => !w.isFixed)).toBe(true)
  })

  it('返回的 winners 数量恒等于 prize.count，isFixed 标记与内定名单一致', () => {
    const result = drawOnePrize(
      pool,
      { ...prize, count: 3 },
      settings({ enableFixed: true, fixedMap: { 'prize-1': ['p5'] } }),
    )
    expect(result.winners).toHaveLength(3)
    expect(result.winners.filter((w) => w.isFixed).map((w) => w.id)).toEqual(['p5'])
    expect(result.prizeId).toBe(prize.id)
    expect(result.prizeName).toBe(prize.name)
    expect(result.timestamp).toBeTypeOf('number')
  })

  it('入参池对象未被修改（深比较断言）', () => {
    const before = structuredClone(pool)
    drawOnePrize(pool, prize, settings({ enableFixed: true, fixedMap: { 'prize-1': ['p1'] } }))
    expect(pool).toEqual(before)
  })

  it('抽奖结果按池顺序无关：仅依赖候选池与设置，无副作用', () => {
    const a = structuredClone(pool)
    const b = structuredClone(pool).reverse()
    const r1 = drawOnePrize(a, prize, settings({ enableFixed: true, fixedMap: { 'prize-1': ['p3'] } }))
    const r2 = drawOnePrize(b, prize, settings({ enableFixed: true, fixedMap: { 'prize-1': ['p3'] } }))
    expect(r1.winners.some((w) => w.id === 'p3')).toBe(true)
    expect(r2.winners.some((w) => w.id === 'p3')).toBe(true)
    expect(a).toEqual(pool)
  })
})

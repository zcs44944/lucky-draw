import { describe, expect, it } from 'vitest'
import { fisherYatesShuffle, randomInt, unbiasedSample } from '@/composables/useRandom'

const people = [
  { id: '1', name: '甲' },
  { id: '2', name: '乙' },
  { id: '3', name: '丙' },
  { id: '4', name: '丁' },
  { id: '5', name: '戊' },
  { id: '6', name: '己' },
]

describe('useRandom', () => {
  it('randomInt 落在 [0, maxExclusive) 且拒绝非法入参', () => {
    for (let i = 0; i < 200; i++) {
      const v = randomInt(6)
      expect(v).toBeGreaterThanOrEqual(0)
      expect(v).toBeLessThan(6)
    }
    expect(() => randomInt(0)).toThrow()
    expect(() => randomInt(-1)).toThrow()
    expect(() => randomInt(1.5)).toThrow()
  })

  it('unbiasedSample：count > pool.length 时抛错', () => {
    expect(() => unbiasedSample(people, 7)).toThrow(/超过候选池/)
  })

  it('unbiasedSample：输出无重复、均属于入参，且不修改入参', () => {
    const snapshot = structuredClone(people)
    const picked = unbiasedSample(people, 4)
    expect(picked).toHaveLength(4)
    expect(new Set(picked.map((p) => p.id)).size).toBe(4)
    for (const p of picked) expect(people.some((o) => o.id === p.id)).toBe(true)
    expect(people).toEqual(snapshot)
  })

  it('fisherYatesShuffle：n=1 时输出等于输入', () => {
    const single = [{ id: 'only' }]
    expect(fisherYatesShuffle(single)).toEqual([{ id: 'only' }])
  })
})

describe.skipIf(process.env.RUN_STAT_TESTS !== '1')('统计检验（RUN_STAT_TESTS=1 启用）', () => {
  it('unbiasedSample 分布检验：1..6 六人池抽 1 人，10000 次每人频次在期望 ±8% 内', () => {
    const counts = new Map<string, number>(people.map((p) => [p.id, 0]))
    const runs = 10000
    for (let i = 0; i < runs; i++) {
      const [picked] = unbiasedSample(people, 1)
      counts.set(picked.id, (counts.get(picked.id) ?? 0) + 1)
    }
    const expected = runs / people.length
    for (const count of counts.values()) {
      expect(Math.abs(count - expected) / expected).toBeLessThan(0.08)
    }
  })

  it('fisherYatesShuffle：5000 次统计每个元素落在每个位置近似均匀', () => {
    const arr = ['a', 'b', 'c', 'd']
    const matrix = arr.map(() => [0, 0, 0, 0])
    const runs = 5000
    for (let i = 0; i < runs; i++) {
      const shuffled = fisherYatesShuffle([...arr])
      shuffled.forEach((value, pos) => {
        matrix[arr.indexOf(value)][pos]++
      })
    }
    const expected = runs / arr.length
    for (const row of matrix) {
      for (const count of row) {
        expect(Math.abs(count - expected) / expected).toBeLessThan(0.12)
      }
    }
  })
})

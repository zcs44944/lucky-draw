import { describe, expect, it } from 'vitest'
import {
  fisherYatesShuffle,
  normalizeWeight,
  randomInt,
  unbiasedSample,
  weightedSample,
} from '@/composables/useRandom'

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

  it('1. unbiasedSample：count > pool.length 时抛错', () => {
    expect(() => unbiasedSample(people, 7)).toThrow(/超过候选池/)
  })

  it('2. unbiasedSample：输出无重复、均属于入参，且不修改入参', () => {
    const snapshot = structuredClone(people)
    const picked = unbiasedSample(people, 4)
    expect(picked).toHaveLength(4)
    expect(new Set(picked.map((p) => p.id)).size).toBe(4)
    for (const p of picked) expect(people.some((o) => o.id === p.id)).toBe(true)
    expect(people).toEqual(snapshot)
  })

  it('6. weightedSample：全零权重降级为均匀采样且不崩溃', () => {
    const zero = [
      { id: '1', weight: 0 },
      { id: '2', weight: -3 },
      { id: '3', weight: undefined },
    ]
    const picked = weightedSample(zero, 3)
    expect(picked).toHaveLength(3)
    expect(new Set(picked.map((p) => p.id)).size).toBe(3)
  })

  it('4. weightedSample：weight undefined / 0 / 负数按 1 处理', () => {
    expect(normalizeWeight({ weight: undefined })).toBe(1)
    expect(normalizeWeight({ weight: 0 })).toBe(1)
    expect(normalizeWeight({ weight: -5 })).toBe(1)
    expect(normalizeWeight({ weight: 0.5 })).toBe(0.5)
    expect(normalizeWeight({ weight: 2 })).toBe(2)
    expect(weightedSample(people, 0)).toEqual([])
    expect(() => weightedSample(people, 7)).toThrow(/超过候选池/)
  })

  it('7. weightedSample：无放回，结果不重复', () => {
    const weighted = people.map((p, i) => ({ ...p, weight: i + 1 }))
    const picked = weightedSample(weighted, 5)
    expect(picked).toHaveLength(5)
    expect(new Set(picked.map((p) => p.id)).size).toBe(5)
  })

  it('8. fisherYatesShuffle：n=1 时输出等于输入', () => {
    const single = [{ id: 'only' }]
    expect(fisherYatesShuffle(single)).toEqual([{ id: 'only' }])
  })
})

describe.skipIf(process.env.RUN_STAT_TESTS !== '1')('统计检验（RUN_STAT_TESTS=1 启用）', () => {
  it('3. unbiasedSample 分布检验：1..6 六人池抽 1 人，10000 次每人频次在期望 ±8% 内', () => {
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

  it('5. weightedSample：0.5 / 1 / 2 三人池，10000 次概率比约 1:2:4', () => {
    const pool = [
      { id: 'a', weight: 0.5 },
      { id: 'b', weight: 1 },
      { id: 'c', weight: 2 },
    ]
    const counts = { a: 0, b: 0, c: 0 }
    const runs = 10000
    for (let i = 0; i < runs; i++) {
      const [picked] = weightedSample(pool, 1)
      counts[picked.id as keyof typeof counts]++
    }
    expect(Math.abs(counts.a / counts.b - 0.5)).toBeLessThan(0.12)
    expect(Math.abs(counts.c / counts.b - 2)).toBeLessThan(0.2)
  })

  it('8. fisherYatesShuffle：5000 次统计每个元素落在每个位置近似均匀', () => {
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

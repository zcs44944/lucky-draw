import { describe, expect, it } from 'vitest'
import {
  WESTERN_ZODIAC_NAMES,
  ZODIAC_ANIMALS,
  ZODIAC_NAMES,
  getWesternZodiacForDate,
  getZodiacForDate,
  getZodiacIndex,
} from '@/utils/calendar'

describe('十二生肖与十二星座外圈计算', () => {
  it('按年份得到当年生肖：2020 鼠、2024 龙、2025 蛇、2026 马', () => {
    expect(ZODIAC_ANIMALS).toHaveLength(12)
    expect(ZODIAC_NAMES).toHaveLength(12)
    expect(ZODIAC_NAMES[6]).toBe('午马')
    expect(getZodiacIndex(2020)).toBe(0)
    expect(getZodiacIndex(2024)).toBe(4)
    expect(getZodiacIndex(2025)).toBe(5)
    expect(getZodiacIndex(2026)).toBe(6)
    expect(getZodiacForDate(new Date(2026, 11, 31))).toMatchObject({ label: '马', name: '午马' })
    expect(getZodiacForDate(new Date(2024, 5, 1)).label).toBe('龙')
  })

  it('按日期得到当前星座并正确处理边界日', () => {
    expect(WESTERN_ZODIAC_NAMES).toHaveLength(12)
    expect(WESTERN_ZODIAC_NAMES[0]).toBe('白羊座')
    expect(getWesternZodiacForDate(new Date(2026, 11, 31)).name).toBe('摩羯座')
    expect(getWesternZodiacForDate(new Date(2026, 0, 19)).name).toBe('摩羯座')
    expect(getWesternZodiacForDate(new Date(2026, 0, 20)).name).toBe('水瓶座')
    expect(getWesternZodiacForDate(new Date(2026, 1, 18)).name).toBe('水瓶座')
    expect(getWesternZodiacForDate(new Date(2026, 1, 19)).name).toBe('双鱼座')
    expect(getWesternZodiacForDate(new Date(2026, 2, 20)).name).toBe('双鱼座')
    expect(getWesternZodiacForDate(new Date(2026, 2, 21)).name).toBe('白羊座')
    expect(getWesternZodiacForDate(new Date(2026, 3, 19)).name).toBe('白羊座')
    expect(getWesternZodiacForDate(new Date(2026, 3, 20)).name).toBe('金牛座')
    expect(getWesternZodiacForDate(new Date(2026, 7, 22)).name).toBe('狮子座')
    expect(getWesternZodiacForDate(new Date(2026, 7, 23)).name).toBe('处女座')
    expect(getWesternZodiacForDate(new Date(2026, 10, 22)).name).toBe('天蝎座')
    expect(getWesternZodiacForDate(new Date(2026, 10, 23)).name).toBe('射手座')
    expect(getWesternZodiacForDate(new Date(2026, 11, 21)).name).toBe('射手座')
    expect(getWesternZodiacForDate(new Date(2026, 11, 22)).name).toBe('摩羯座')
  })
})

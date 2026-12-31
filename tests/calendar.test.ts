import { describe, expect, it } from 'vitest'
import {
  CLOCK_HOURS,
  ZODIAC_ANIMALS,
  getClockHourIndex,
  getZodiacForDate,
  getZodiacIndex,
} from '@/utils/calendar'

describe('生肖与时钟外圈计算', () => {
  it('按年份得到当年生肖：2024 龙、2025 蛇、2026 马、2020 鼠', () => {
    expect(ZODIAC_ANIMALS).toHaveLength(12)
    expect(getZodiacIndex(2020)).toBe(0)
    expect(getZodiacIndex(2024)).toBe(4)
    expect(getZodiacIndex(2025)).toBe(5)
    expect(getZodiacIndex(2026)).toBe(6)
    expect(getZodiacForDate(new Date(2026, 11, 31)).label).toBe('马')
    expect(getZodiacForDate(new Date(2024, 5, 1)).label).toBe('龙')
  })

  it('时钟标签 12 在顶部，当前小时正确映射到表盘下标', () => {
    expect(CLOCK_HOURS).toHaveLength(12)
    expect(CLOCK_HOURS[0]).toBe('12')
    expect(getClockHourIndex(new Date(2026, 11, 31, 0, 10))).toBe(0)
    expect(getClockHourIndex(new Date(2026, 11, 31, 12, 10))).toBe(0)
    expect(getClockHourIndex(new Date(2026, 11, 31, 11, 34))).toBe(11)
    expect(getClockHourIndex(new Date(2026, 11, 31, 15, 0))).toBe(3)
    expect(getClockHourIndex(new Date(2026, 11, 31, 23, 0))).toBe(11)
  })
})

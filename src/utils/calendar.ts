/** 十二生肖（按顺序：鼠牛虎兔龙蛇马羊猴鸡狗猪） */
export const ZODIAC_ANIMALS = ['鼠', '牛', '虎', '兔', '龙', '蛇', '马', '羊', '猴', '鸡', '狗', '猪'] as const

/** 时钟 12 小时标签（12 在正上方，顺时针 1–11） */
export const CLOCK_HOURS = ['12', '1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11'] as const

/** 按年份计算生肖下标：2020 鼠(0)、2021 牛(1) … 2026 马(6) */
export function getZodiacIndex(year: number): number {
  return (((year - 4) % 12) + 12) % 12
}

/** 当前年份对应生肖（按公历年份判断，例如 2026 年为马年） */
export function getZodiacForDate(date: Date = new Date()): { index: number; label: string; year: number } {
  const year = date.getFullYear()
  const index = getZodiacIndex(year)
  return { index, label: ZODIAC_ANIMALS[index] ?? '鼠', year }
}

/** 当前小时在 12 小时表盘上的下标：0 点/12 点 → 0（标签 12），13 点 → 1（标签 1） */
export function getClockHourIndex(date: Date = new Date()): number {
  return date.getHours() % 12
}

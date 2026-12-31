/** 十二生肖（单字顺序：鼠牛虎兔龙蛇马羊猴鸡狗猪） */
export const ZODIAC_ANIMALS = ['鼠', '牛', '虎', '兔', '龙', '蛇', '马', '羊', '猴', '鸡', '狗', '猪'] as const

/** 十二生肖中文全称（子鼠 丑牛 寅虎 … 亥猪） */
export const ZODIAC_NAMES = [
  '子鼠',
  '丑牛',
  '寅虎',
  '卯兔',
  '辰龙',
  '巳蛇',
  '午马',
  '未羊',
  '申猴',
  '酉鸡',
  '戌狗',
  '亥猪',
] as const

/** 十二生肖动物小图标 */
export const ZODIAC_EMOJIS = ['🐭', '🐮', '🐯', '🐰', '🐲', '🐍', '🐴', '🐑', '🐵', '🐔', '🐶', '🐷'] as const

/** 时钟 12 小时罗马数字（Ⅻ 在正上方，顺时针 Ⅰ–Ⅺ） */
export const CLOCK_HOURS = ['Ⅻ', 'Ⅰ', 'Ⅱ', 'Ⅲ', 'Ⅳ', 'Ⅴ', 'Ⅵ', 'Ⅶ', 'Ⅷ', 'Ⅸ', 'Ⅹ', 'Ⅺ'] as const

/** 按年份计算生肖下标：2020 鼠(0)、2021 牛(1) … 2026 马(6) */
export function getZodiacIndex(year: number): number {
  return (((year - 4) % 12) + 12) % 12
}

/** 当前年份对应生肖（按公历年份判断，例如 2026 年为马年） */
export function getZodiacForDate(date: Date = new Date()): {
  index: number
  label: string
  name: string
  emoji: string
  year: number
} {
  const year = date.getFullYear()
  const index = getZodiacIndex(year)
  return {
    index,
    label: ZODIAC_ANIMALS[index] ?? '鼠',
    name: ZODIAC_NAMES[index] ?? '子鼠',
    emoji: ZODIAC_EMOJIS[index] ?? '🐭',
    year,
  }
}

/** 当前小时在 12 小时表盘上的下标：0 点/12 点 → 0（Ⅻ），13 点 → 1（Ⅰ） */
export function getClockHourIndex(date: Date = new Date()): number {
  return date.getHours() % 12
}

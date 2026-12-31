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

/** 西方十二星座（白羊 → 双鱼，与图标合图 4×3 顺序一致） */
export const WESTERN_ZODIAC_NAMES = [
  '白羊座',
  '金牛座',
  '双子座',
  '巨蟹座',
  '狮子座',
  '处女座',
  '天秤座',
  '天蝎座',
  '射手座',
  '摩羯座',
  '水瓶座',
  '双鱼座',
] as const

/** 按年份计算生肖下标：2020 鼠(0)、2021 牛(1) … 2026 马(6) */
export function getZodiacIndex(year: number): number {
  return (((year - 4) % 12) + 12) % 12
}

/** 当前年份对应生肖（按公历年份判断，例如 2026 年为马年） */
export function getZodiacForDate(date: Date = new Date()): { index: number; label: string; name: string; year: number } {
  const year = date.getFullYear()
  const index = getZodiacIndex(year)
  return {
    index,
    label: ZODIAC_ANIMALS[index] ?? '鼠',
    name: ZODIAC_NAMES[index] ?? '子鼠',
    year,
  }
}

/** 每月进入下一个星座的起始日（从该日起属于 MONTH_SIGNS 对应星座） */
const WESTERN_SWITCH_DAY = [20, 19, 21, 20, 21, 22, 23, 23, 23, 24, 23, 22] as const
/** 1–12 月「切换日当天及之后」所属星座下标 */
const WESTERN_MONTH_SIGNS = [10, 11, 0, 1, 2, 3, 4, 5, 6, 7, 8, 9] as const

/** 按公历日期计算当前所属星座（例如 12 月 31 日为摩羯座） */
export function getWesternZodiacForDate(date: Date = new Date()): { index: number; name: string } {
  const month = date.getMonth()
  const day = date.getDate()
  const index =
    day >= (WESTERN_SWITCH_DAY[month] ?? 1)
      ? (WESTERN_MONTH_SIGNS[month] ?? 0)
      : (WESTERN_MONTH_SIGNS[(month + 11) % 12] ?? 9)
  return { index, name: WESTERN_ZODIAC_NAMES[index] ?? '白羊座' }
}

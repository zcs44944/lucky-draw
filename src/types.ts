/** 参与者 */
export interface Participant {
  id: string
  name: string
  department?: string
  employeeId?: string
}

/** 中奖人是抽奖当时的快照，isFixed 标记是否来自内定名单；历史不可回溯 */
export interface Winner extends Participant {
  isFixed: boolean
}

/** 奖项按 order 排名，依次抽取 */
export interface Prize {
  id: string
  name: string
  description: string
  count: number
  order: number
}

export interface DrawResult {
  prizeId: string
  prizeName: string
  winners: Winner[]
  timestamp: number
}

export interface HistoryEntry extends DrawResult {
  prizeDescription: string
  activityName: string
}

export type AdminAction = 'addFixed' | 'removeFixed'

export interface AdminLog {
  id: string
  action: AdminAction
  prizeKey?: string // prizeId
  participantIds: string[]
  time: number
}

export type ThemeName = 'tech' | 'festive' | 'minimal'

export interface AppSettings {
  activityName: string
  logoKey?: string
  theme: ThemeName
  /** 抽奖音效与配音总开关 */
  audioEnabled: boolean
  /** 自定义 MP3 在 IndexedDB 中的 key */
  customAudioKey?: string
  /** 开：每人最多中奖一次；关：纯看运气，可重复中奖 */
  noRepeat: boolean
  /** 内定（必抽人员）总开关，默认关闭 */
  enableFixed: boolean
  /** 奖项 ID -> 必抽人员 ID 列表 */
  fixedMap: Record<string, string[]>
  /** 名字滚动时长（毫秒） */
  rollingDurationMs: number
  /** 每位中奖者逐个揭晓的间隔（毫秒） */
  revealIntervalMs: number
  /** 旧配置保留字段（毫秒）；v3 起奖项之间固定等待主持人按「继续抽奖」 */
  prizeGapMs: number
  /** 开：同一奖项内每弹出一位中奖者都暂停等待「继续抽奖」；关：按间隔自动接连弹出 */
  pauseBetweenWinners: boolean
  /** 启动时先播放开场秀（点击「开启年度盛典」后进入主舞台） */
  introEnabled: boolean
  /** 自定义开场视频在 IndexedDB 中的 key，留空则使用当前主题的内置开场动画 */
  introVideoKey?: string
  /** 自定义开场视频原始文件名（仅用于设置页展示） */
  introVideoName?: string
}

/** 幸运大转盘：礼物库存即份数，每份占转盘一格 */
export interface WheelGift {
  id: string
  name: string
  emoji: string
  total: number
  remaining: number
}

export interface WheelSettings {
  /** 转盘旋转时长（毫秒） */
  spinDurationMs: number
  /** 是否保留「谢谢参与」格 */
  showThanks: boolean
  /** 「谢谢参与」出现几个格子（填几就占几格，每个格子概率相等） */
  thanksCount: number
  /** 是否记录上台抽奖人姓名 */
  recordPlayer: boolean
}

export interface WheelRecord {
  id: string
  giftId: string | null
  giftName: string
  emoji: string
  playerName?: string
  timestamp: number
}

export interface WheelSlice {
  key: string
  giftId: string | null
  label: string
  emoji: string
}

export interface Snapshot {
  name: string
  time: number
  participants: Participant[]
  prizes: Prize[]
  settings: AppSettings
}

export interface ExportConfig {
  participants: Participant[]
  prizes: Prize[]
  settings: AppSettings
}

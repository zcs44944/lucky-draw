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
  /** 每个奖项之间的停顿（毫秒） */
  prizeGapMs: number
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

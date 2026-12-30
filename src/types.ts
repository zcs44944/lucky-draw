/** 参与者；weight 仅有效正数生效，undefined / 0 / 负数等价权重 1 */
export interface Participant {
  id: string
  name: string
  department?: string
  employeeId?: string
  weight?: number
}

/** 单次抽奖结果中的中奖人，isFixed 为该次抽奖当时的快照标记 */
export interface Winner extends Participant {
  isFixed: boolean
}

export interface Prize {
  id: string
  name: string
  description: string
  count: number
  order: number
  /** 单奖项不重复中奖，优先级高于全局 globalNoRepeat */
  noRepeat: boolean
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

export type AdminAction = 'addFixed' | 'removeFixed' | 'addExclude' | 'removeExclude'

export interface AdminLog {
  id: string
  action: AdminAction
  prizeKey?: string // prizeId | 'global'
  participantIds: string[]
  time: number
}

export type ThemeName = 'festive' | 'tech' | 'minimal'

export interface AppSettings {
  activityName: string
  logoKey?: string
  theme: ThemeName
  musicEnabled: boolean
  bgmVolume: number
  effectVolume: number
  globalNoRepeat: boolean

  /** 默认 false；定向配置模块总开关 */
  enableAdmin: boolean
  /** 默认空；仅简易入口校验，非安全机制 */
  adminSecret: string
  /** Logo 连点 5 次入口，默认 false */
  enableLogoTapEntry: boolean
  fixedMap: Record<string, string[]>
  excludeMap: Record<string, string[]>

  weightedMode: boolean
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

export type RevealMode = 'sequential' | 'simultaneous'

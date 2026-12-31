import { z } from 'zod'
import type { AppSettings } from '@/types'

export const SCHEMA_VERSION = 2
export const VERSION_KEY = 'luckydraw:version'

const stringArrayMap = z.record(z.string(), z.array(z.string()))

export const participantSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  department: z.string().optional(),
  employeeId: z.string().optional(),
})

export const prizeSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  description: z.string(),
  count: z.number().int().positive(),
  order: z.number().int().nonnegative(),
})

export const winnerSchema = participantSchema.extend({ isFixed: z.boolean() })

export const drawResultSchema = z.object({
  prizeId: z.string(),
  prizeName: z.string(),
  winners: z.array(winnerSchema),
  timestamp: z.number(),
})

export const historyEntrySchema = drawResultSchema.extend({
  prizeDescription: z.string(),
  activityName: z.string(),
})

export const adminLogSchema = z.object({
  id: z.string().min(1),
  action: z.enum(['addFixed', 'removeFixed']),
  prizeKey: z.string().optional(),
  participantIds: z.array(z.string()),
  time: z.number(),
})

export const settingsSchema = z.object({
  activityName: z.string(),
  logoKey: z.string().optional(),
  theme: z.enum(['tech', 'festive', 'minimal']),
  audioEnabled: z.boolean(),
  customAudioKey: z.string().optional(),
  noRepeat: z.boolean(),
  enableFixed: z.boolean(),
  fixedMap: stringArrayMap,
  rollingDurationMs: z.number().min(300).max(20000),
  revealIntervalMs: z.number().min(100).max(10000),
  prizeGapMs: z.number().min(0).max(10000),
  pauseBetweenWinners: z.boolean().default(true),
  introEnabled: z.boolean().default(true),
  introVideoKey: z.string().optional(),
  introVideoName: z.string().optional(),
})

export const wheelGiftSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  emoji: z.string().min(1),
  total: z.number().int().positive(),
  remaining: z.number().int().nonnegative(),
})

export const wheelSettingsSchema = z.object({
  spinDurationMs: z.number().min(1500).max(12000),
  showThanks: z.boolean(),
  thanksCount: z.number().int().min(1).max(12).default(1),
  recordPlayer: z.boolean(),
})

export const wheelRecordSchema = z.object({
  id: z.string().min(1),
  giftId: z.string().nullable(),
  giftName: z.string(),
  emoji: z.string(),
  playerName: z.string().optional(),
  timestamp: z.number(),
})

export const DEFAULT_WHEEL_SETTINGS = {
  spinDurationMs: 4500,
  showThanks: true,
  thanksCount: 1,
  recordPlayer: false,
}

export const exportConfigSchema = z.object({
  participants: z.array(participantSchema),
  prizes: z.array(prizeSchema),
  settings: settingsSchema,
})

export const snapshotSchema = z.object({
  name: z.string().min(1),
  time: z.number(),
  participants: z.array(participantSchema),
  prizes: z.array(prizeSchema),
  settings: settingsSchema,
})

export const DEFAULT_SETTINGS: AppSettings = {
  activityName: '2026 年会抽奖',
  theme: 'tech',
  audioEnabled: true,
  noRepeat: true,
  enableFixed: false,
  fixedMap: {},
  rollingDurationMs: 2400,
  revealIntervalMs: 1100,
  prizeGapMs: 900,
  pauseBetweenWinners: true,
  introEnabled: true,
}

export function formatZodError(error: z.ZodError): string {
  const issues = error.issues.map((issue) => {
    const path = issue.path.length > 0 ? issue.path.join('.') : '根节点'
    return `${path}: ${issue.message}`
  })
  return `数据校验失败 → ${issues.slice(0, 5).join('；')}`
}

/** 兼容旧版配置升级：缺失字段一律回落到默认值，合法自定义值（节奏、开关、主题）不丢失 */
export function migrateSettings(raw: unknown): AppSettings {
  const parsed = settingsSchema.safeParse(raw)
  if (parsed.success) return parsed.data as AppSettings
  if (typeof raw !== 'object' || raw === null) return { ...DEFAULT_SETTINGS, fixedMap: {} }
  const old = raw as Record<string, unknown>
  const fixedMap =
    typeof old.fixedMap === 'object' &&
    old.fixedMap !== null &&
    stringArrayMap.safeParse(old.fixedMap).success
      ? (old.fixedMap as Record<string, string[]>)
      : {}
  const merged: Record<string, unknown> = {
    ...DEFAULT_SETTINGS,
    ...old,
    fixedMap,
  }
  // 兼容更早版本字段命名
  if (typeof old.noRepeat !== 'boolean' && typeof old.globalNoRepeat === 'boolean') {
    merged.noRepeat = old.globalNoRepeat
  }
  if (typeof old.enableFixed !== 'boolean' && typeof old.enableAdmin === 'boolean') {
    merged.enableFixed = old.enableAdmin
  }
  const upgraded = settingsSchema.safeParse(merged)
  return upgraded.success ? (upgraded.data as AppSettings) : { ...DEFAULT_SETTINGS, fixedMap: {} }
}

export function parseExportConfig(input: unknown) {
  return exportConfigSchema.parse(input)
}

export function parseParticipants(input: unknown) {
  return z.array(participantSchema).parse(input)
}

export function parsePrizes(input: unknown) {
  return z.array(prizeSchema).parse(input)
}

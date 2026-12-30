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
})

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
}

export function formatZodError(error: z.ZodError): string {
  const issues = error.issues.map((issue) => {
    const path = issue.path.length > 0 ? issue.path.join('.') : '根节点'
    return `${path}: ${issue.message}`
  })
  return `数据校验失败 → ${issues.slice(0, 5).join('；')}`
}

/** 兼容旧版配置升级到 v2，避免用户旧数据直接报错 */
export function migrateSettings(raw: unknown): AppSettings {
  const parsed = settingsSchema.safeParse(raw)
  if (parsed.success) return parsed.data as AppSettings
  if (typeof raw !== 'object' || raw === null) return { ...DEFAULT_SETTINGS, fixedMap: {} }
  const old = raw as Record<string, unknown>
  const fixedMap =
    typeof old.fixedMap === 'object' && old.fixedMap !== null
      ? stringArrayMap.safeParse(old.fixedMap).success
        ? (old.fixedMap as Record<string, string[]>)
        : {}
      : {}
  return {
    ...DEFAULT_SETTINGS,
    activityName: typeof old.activityName === 'string' ? old.activityName : DEFAULT_SETTINGS.activityName,
    theme: old.theme === 'festive' || old.theme === 'minimal' || old.theme === 'tech' ? old.theme : 'tech',
    logoKey: typeof old.logoKey === 'string' ? old.logoKey : undefined,
    noRepeat: typeof old.globalNoRepeat === 'boolean' ? old.globalNoRepeat : true,
    enableFixed: typeof old.enableAdmin === 'boolean' ? old.enableAdmin : false,
    fixedMap,
  }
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

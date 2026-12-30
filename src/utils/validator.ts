import { z } from 'zod'
import type { AppSettings, ExportConfig, Participant, Prize } from '@/types'

export const SCHEMA_VERSION = 1
export const VERSION_KEY = 'luckydraw:version'

const stringArrayMap = z.record(z.string(), z.array(z.string()))

export const participantSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  department: z.string().optional(),
  employeeId: z.string().optional(),
  weight: z.number().finite().optional(),
})

export const prizeSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  description: z.string(),
  count: z.number().int().positive(),
  order: z.number().int().nonnegative(),
  noRepeat: z.boolean(),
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
  action: z.enum(['addFixed', 'removeFixed', 'addExclude', 'removeExclude']),
  prizeKey: z.string().optional(),
  participantIds: z.array(z.string()),
  time: z.number(),
})

export const settingsSchema = z.object({
  activityName: z.string(),
  logoKey: z.string().optional(),
  theme: z.enum(['festive', 'tech', 'minimal']),
  musicEnabled: z.boolean(),
  bgmVolume: z.number().min(0).max(1),
  effectVolume: z.number().min(0).max(1),
  globalNoRepeat: z.boolean(),
  enableAdmin: z.boolean(),
  adminSecret: z.string(),
  enableLogoTapEntry: z.boolean(),
  fixedMap: stringArrayMap,
  excludeMap: stringArrayMap,
  weightedMode: z.boolean(),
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
  theme: 'festive',
  musicEnabled: true,
  bgmVolume: 0.35,
  effectVolume: 0.6,
  globalNoRepeat: true,
  enableAdmin: false,
  adminSecret: '',
  enableLogoTapEntry: false,
  fixedMap: {},
  excludeMap: {},
  weightedMode: false,
}

/** 将 Zod 错误格式化为可读的字段提示 */
export function formatZodError(error: z.ZodError): string {
  const issues = error.issues.map((issue) => {
    const path = issue.path.length > 0 ? issue.path.join('.') : '根节点'
    return `${path}: ${issue.message}`
  })
  return `数据校验失败 → ${issues.slice(0, 5).join('；')}`
}

export function parseSettings(input: unknown): AppSettings {
  return settingsSchema.parse(input) as AppSettings
}

export function parseExportConfig(input: unknown): ExportConfig {
  return exportConfigSchema.parse(input) as ExportConfig
}

export function parseParticipants(input: unknown): Participant[] {
  return z.array(participantSchema).parse(input) as Participant[]
}

export function parsePrizes(input: unknown): Prize[] {
  return z.array(prizeSchema).parse(input) as Prize[]
}

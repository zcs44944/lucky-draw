import { z } from 'zod'
import { formatZodError, parseExportConfig } from '@/utils/validator'
import { toCsv } from '@/utils/csv'
import { downloadText, safeFilename } from '@/utils/export'
import { useParticipantStore } from '@/stores/participant'
import { usePrizeStore } from '@/stores/prize'
import { useSettingsStore } from '@/stores/settings'
import { useDrawHistoryStore } from '@/stores/drawHistory'
import type { ExportConfig } from '@/types'

export function buildWinnersCsv(): string {
  const history = useDrawHistoryStore().items
  const activityName = useSettingsStore().settings.activityName
  return toCsv([
    ['活动名称', '奖项', '奖品', '姓名', '部门', '工号', '时间', 'isFixed'],
    ...history.flatMap((entry) =>
      entry.winners.map((w) => [
        entry.activityName || activityName,
        entry.prizeName,
        entry.prizeDescription,
        w.name,
        w.department ?? '',
        w.employeeId ?? '',
        new Date(entry.timestamp).toLocaleString('zh-CN', { hour12: false }),
        w.isFixed ? 'true' : 'false',
      ]),
    ),
  ])
}

export function exportWinnersCsv(): void {
  downloadText(buildWinnersCsv(), `${safeFilename(useSettingsStore().settings.activityName)}-中奖名单.csv`, 'text/csv;charset=utf-8')
}

export function buildConfigJson(): string {
  const config: ExportConfig = {
    participants: useParticipantStore().items,
    prizes: usePrizeStore().items,
    settings: useSettingsStore().settings,
  }
  return JSON.stringify(config, null, 2)
}

export function exportConfigJson(): void {
  downloadText(buildConfigJson(), `${safeFilename(useSettingsStore().settings.activityName)}-配置备份.json`, 'application/json;charset=utf-8')
}

/** 配置 JSON 导入：先过 Zod，失败给出字段级提示，不静默吞掉 */
export function importConfigJson(text: string): void {
  let raw: unknown
  try {
    raw = JSON.parse(text)
  } catch {
    throw new Error('不是合法 JSON 文件')
  }
  let config: ExportConfig
  try {
    config = parseExportConfig(raw)
  } catch (error) {
    throw new Error(error instanceof z.ZodError ? formatZodError(error) : String(error))
  }
  useParticipantStore().replaceAll(config.participants)
  usePrizeStore().replaceAll(config.prizes)
  useSettingsStore().update(config.settings)
}

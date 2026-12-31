import * as XLSX from 'xlsx'
import { z } from 'zod'
import { formatZodError, migrateSettings, parseExportConfig } from '@/utils/validator'
import { toCsv } from '@/utils/csv'
import { downloadBlob, downloadText, safeFilename } from '@/utils/export'
import { useParticipantStore } from '@/stores/participant'
import { usePrizeStore } from '@/stores/prize'
import { useSettingsStore } from '@/stores/settings'
import { useDrawHistoryStore } from '@/stores/drawHistory'
import { useWheelStore } from '@/stores/wheel'
import type { AppSettings, DrawResult, ExportConfig } from '@/types'

function winnerRows(): Array<Array<string | number>> {
  const history = useDrawHistoryStore().items
  const orderedPrizes = usePrizeStore().sorted
  // 按奖项排名依次排列，同奖项内按中奖顺序
  const sortedEntries = [...history].sort((a, b) => {
    const ai = orderedPrizes.findIndex((p) => p.id === a.prizeId)
    const bi = orderedPrizes.findIndex((p) => p.id === b.prizeId)
    return (ai < 0 ? 999 : ai) - (bi < 0 ? 999 : bi) || a.timestamp - b.timestamp
  })
  return [
    ['奖项排名', '奖项', '奖品', '姓名', '部门', '工号', '时间', '是否内定'],
    ...sortedEntries.flatMap((entry) => {
      const rank = orderedPrizes.findIndex((p) => p.id === entry.prizeId) + 1
      return entry.winners.map((w) => [
        rank || '',
        entry.prizeName,
        entry.prizeDescription,
        w.name,
        w.department ?? '',
        w.employeeId ?? '',
        new Date(entry.timestamp).toLocaleString('zh-CN', { hour12: false }),
        w.isFixed ? '是' : '否',
      ])
    }),
  ]
}

/** 导出电子表格 .xlsx（按奖项排名依次排列） */
export function exportWinnersXlsx(): void {
  const rows = winnerRows()
  const sheet = XLSX.utils.aoa_to_sheet(rows)
  sheet['!cols'] = [{ wch: 10 }, { wch: 14 }, { wch: 20 }, { wch: 14 }, { wch: 14 }, { wch: 12 }, { wch: 20 }, { wch: 10 }]
  const book = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(book, sheet, '中奖名单')
  const out = XLSX.write(book, { bookType: 'xlsx', type: 'array' }) as ArrayBuffer
  downloadBlob(
    new Blob([out], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }),
    `${safeFilename(useSettingsStore().settings.activityName)}-中奖名单.xlsx`,
  )
}

/** 导出 CSV（带 BOM，兼容 Excel） */
export function exportWinnersCsv(): void {
  downloadText(toCsv(winnerRows()), `${safeFilename(useSettingsStore().settings.activityName)}-中奖名单.csv`, 'text/csv;charset=utf-8')
}

function wheelRows(): Array<Array<string | number>> {
  const records = [...useWheelStore().history].sort((a, b) => a.timestamp - b.timestamp)
  return [
    ['序号', '时间', '上台人', '抽中奖品', '图标'],
    ...records.map((r, i) => [
      i + 1,
      new Date(r.timestamp).toLocaleString('zh-CN', { hour12: false }),
      r.playerName ?? '',
      r.giftName,
      r.emoji,
    ]),
  ]
}

/** 导出幸运大转盘领奖记录 .xlsx（与名单抽奖导出互不覆盖） */
export function exportWheelXlsx(): void {
  const sheet = XLSX.utils.aoa_to_sheet(wheelRows())
  sheet['!cols'] = [{ wch: 8 }, { wch: 22 }, { wch: 14 }, { wch: 20 }, { wch: 8 }]
  const book = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(book, sheet, '转盘领奖记录')
  const out = XLSX.write(book, { bookType: 'xlsx', type: 'array' }) as ArrayBuffer
  downloadBlob(
    new Blob([out], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }),
    `${safeFilename(useSettingsStore().settings.activityName)}-转盘领奖记录.xlsx`,
  )
}

export function exportWheelCsv(): void {
  downloadText(
    toCsv(wheelRows()),
    `${safeFilename(useSettingsStore().settings.activityName)}-转盘领奖记录.csv`,
    'text/csv;charset=utf-8',
  )
}

/** 本轮单个奖项的中奖名单行：用于大屏本轮小名单汇总导出（完整总榜仍由 exportWinnersXlsx 提供） */
export function roundWinnerRows(result: DrawResult, prizeDescription = ''): Array<Array<string | number>> {
  return [
    ['序号', '姓名', '部门', '工号', '奖项', '奖品', '时间', '是否内定'],
    ...result.winners.map((w, i) => [
      i + 1,
      w.name,
      w.department ?? '',
      w.employeeId ?? '',
      result.prizeName,
      prizeDescription,
      new Date(result.timestamp).toLocaleString('zh-CN', { hour12: false }),
      w.isFixed ? '是' : '否',
    ]),
  ]
}

function roundFileStem(result: DrawResult): string {
  return `${safeFilename(useSettingsStore().settings.activityName)}-${safeFilename(result.prizeName)}-中奖名单`
}

function sheetName(name: string): string {
  const cleaned = name.replace(/[\\/?*[\]:]/g, ' ').trim().slice(0, 28)
  return cleaned || '本轮中奖名单'
}

/** 导出本轮单个奖项的中奖名单 .xlsx */
export function exportRoundXlsx(result: DrawResult, prizeDescription = ''): void {
  const sheet = XLSX.utils.aoa_to_sheet(roundWinnerRows(result, prizeDescription))
  sheet['!cols'] = [{ wch: 8 }, { wch: 14 }, { wch: 14 }, { wch: 12 }, { wch: 14 }, { wch: 20 }, { wch: 20 }, { wch: 10 }]
  const book = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(book, sheet, sheetName(result.prizeName))
  const out = XLSX.write(book, { bookType: 'xlsx', type: 'array' }) as ArrayBuffer
  downloadBlob(
    new Blob([out], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }),
    `${roundFileStem(result)}.xlsx`,
  )
}

/** 导出本轮单个奖项的中奖名单 CSV（带 BOM） */
export function exportRoundCsv(result: DrawResult, prizeDescription = ''): void {
  downloadText(
    toCsv(roundWinnerRows(result, prizeDescription)),
    `${roundFileStem(result)}.csv`,
    'text/csv;charset=utf-8',
  )
}

/**
 * 配置备份只迁移「可搬运」的设置：名单、奖项、规则、主题与活动名。
 * Logo / MP3 / 开场视频属于当前浏览器 IndexedDB 中的本机文件，索引不随 JSON 跨电脑迁移。
 */
function stripLocalAssetKeys(settings: AppSettings): AppSettings {
  const copy = { ...settings }
  delete copy.logoKey
  delete copy.customAudioKey
  delete copy.introVideoKey
  delete copy.introVideoName
  return copy
}

/** 人员名单导入模板行：与「导入 CSV / Excel」及批量粘贴格式保持一致 */
export const ROSTER_TEMPLATE_ROWS: string[][] = [
  ['姓名', '部门', '工号'],
  ['张三', '研发部', 'RD001'],
  ['李四', '市场部', 'MK001'],
  ['王五', '销售部', 'SL001'],
  ['赵六', '人力资源部', 'HR001'],
  ['钱七', '财务部', 'FI001'],
]

/** 下载人员名单 Excel 导入模板（三列：姓名 / 部门 / 工号） */
export function downloadRosterTemplate(): void {
  const sheet = XLSX.utils.aoa_to_sheet(ROSTER_TEMPLATE_ROWS)
  sheet['!cols'] = [{ wch: 16 }, { wch: 18 }, { wch: 14 }]
  const book = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(book, sheet, '人员名单模板')
  const out = XLSX.write(book, { bookType: 'xlsx', type: 'array' }) as ArrayBuffer
  downloadBlob(
    new Blob([out], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }),
    'LuckyDraw-人员名单导入模板.xlsx',
  )
}

export function buildConfigJson(): string {
  const config: ExportConfig = {
    participants: useParticipantStore().items,
    prizes: usePrizeStore().items,
    settings: stripLocalAssetKeys(useSettingsStore().settings),
  }
  return JSON.stringify(config, null, 2)
}

export function exportConfigJson(): void {
  downloadText(buildConfigJson(), `${safeFilename(useSettingsStore().settings.activityName)}-配置备份.json`, 'application/json;charset=utf-8')
}

export function importConfigJson(text: string): void {
  let raw: unknown
  try {
    raw = JSON.parse(text)
  } catch {
    throw new Error('不是合法 JSON 文件')
  }
  let config: ExportConfig
  try {
    config = parseExportConfig(raw) as ExportConfig
    config.settings = migrateSettings(config.settings)
  } catch (error) {
    throw new Error(error instanceof z.ZodError ? formatZodError(error) : String(error))
  }
  const settingsStore = useSettingsStore()
  // 旧备份文件可能仍带着原电脑的素材 key：导入时丢弃远端 key，只保留本机已上传的素材
  const localAssets = {
    logoKey: settingsStore.settings.logoKey,
    customAudioKey: settingsStore.settings.customAudioKey,
    introVideoKey: settingsStore.settings.introVideoKey,
    introVideoName: settingsStore.settings.introVideoName,
  }
  useParticipantStore().replaceAll(config.participants)
  usePrizeStore().replaceAll(config.prizes)
  settingsStore.update({ ...stripLocalAssetKeys(config.settings), ...localAssets })
}

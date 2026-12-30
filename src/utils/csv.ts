import type { Participant } from '@/types'

export interface ParsedCsvRow {
  name: string
  department?: string
  employeeId?: string
  weight?: number
}

export interface CsvPreview {
  rows: ParsedCsvRow[]
  warnings: string[]
  ignoredHeaders: string[]
}

export const GBK_HINT = '文件可能为 GBK 编码，请另存为 UTF-8 后重试'

const HEADER_ALIASES: Record<string, keyof ParsedCsvRow> = {
  name: 'name',
  姓名: 'name',
  department: 'department',
  dept: 'department',
  部门: 'department',
  employeeid: 'employeeId',
  employee_id: 'employeeId',
  workid: 'employeeId',
  工号: 'employeeId',
  weight: 'weight',
  权重: 'weight',
}

/** 优先按 UTF-8 严格解析；检测到非法字节序列（常见于 GBK）时明确提示 */
export function decodeCsvBuffer(buffer: ArrayBuffer): string {
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(buffer)
  } catch {
    throw new Error(GBK_HINT)
  }
}

/** 支持引号包裹、转义双引号与换行的 RFC 4180 简化解析 */
export function parseCsvText(text: string): string[][] {
  const input = text.replace(/^\uFEFF/, '')
  const rows: string[][] = []
  let row: string[] = []
  let field = ''
  let quoted = false
  for (let i = 0; i < input.length; i++) {
    const ch = input[i]
    if (quoted) {
      if (ch === '"' && input[i + 1] === '"') {
        field += '"'
        i++
      } else if (ch === '"') {
        quoted = false
      } else {
        field += ch
      }
    } else if (ch === '"' && field === '') {
      quoted = true
    } else if (ch === ',') {
      row.push(field.trim())
      field = ''
    } else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && input[i + 1] === '\n') i++
      row.push(field.trim())
      if (row.some((cell) => cell !== '')) rows.push(row)
      row = []
      field = ''
    } else {
      field += ch
    }
  }
  row.push(field.trim())
  if (row.some((cell) => cell !== '')) rows.push(row)
  return rows
}

/** CSV 表头大小写宽松匹配，无法识别的列忽略并在预览中提示 */
export function parseParticipantsCsv(text: string): CsvPreview {
  const matrix = parseCsvText(text)
  if (matrix.length === 0) {
    return { rows: [], warnings: ['文件为空'], ignoredHeaders: [] }
  }
  const headers = matrix[0]
  const columnMap: Partial<Record<keyof ParsedCsvRow, number>> = {}
  const ignoredHeaders: string[] = []
  headers.forEach((header, index) => {
    const key = HEADER_ALIASES[header.toLowerCase().trim()]
    if (key && columnMap[key] === undefined) columnMap[key] = index
    else ignoredHeaders.push(header)
  })
  if (columnMap.name === undefined) {
    return {
      rows: [],
      warnings: ['未找到必填表头 name（或「姓名」）'],
      ignoredHeaders,
    }
  }

  const warnings: string[] = []
  const rows: ParsedCsvRow[] = []
  const seen = new Set<string>()
  for (let r = 1; r < matrix.length; r++) {
    const cells = matrix[r]
    const get = (key: keyof ParsedCsvRow): string => {
      const idx = columnMap[key]
      return idx === undefined ? '' : (cells[idx] ?? '').trim()
    }
    const name = get('name')
    if (!name) {
      warnings.push(`第 ${r + 1} 行姓名为空，已跳过`)
      continue
    }
    if (seen.has(name)) {
      warnings.push(`第 ${r + 1} 行「${name}」重复，已跳过`)
      continue
    }
    seen.add(name)
    const item: ParsedCsvRow = { name }
    const department = get('department')
    const employeeId = get('employeeId')
    if (department) item.department = department
    if (employeeId) item.employeeId = employeeId
    const weightRaw = get('weight')
    if (weightRaw !== '') {
      const weight = Number(weightRaw)
      if (Number.isFinite(weight) && weight > 0) item.weight = weight
      else warnings.push(`第 ${r + 1} 行「${name}」权重无效，已按默认权重处理`)
    }
    rows.push(item)
  }
  return { rows, warnings, ignoredHeaders }
}

function escapeCell(value: string | number | boolean | undefined | null): string {
  const s = value === undefined || value === null ? '' : String(value)
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
}

/** 导出 CSV 统一加 BOM \uFEFF，保证 Excel 直接打开中文不乱码 */
export function toCsv(rows: Array<Array<string | number | boolean | undefined | null>>): string {
  return '\uFEFF' + rows.map((row) => row.map(escapeCell).join(',')).join('\r\n')
}

export function participantsToImportCsv(participants: Participant[]): string {
  return toCsv([
    ['name', 'department', 'employeeId', 'weight'],
    ...participants.map((p) => [p.name, p.department ?? '', p.employeeId ?? '', p.weight ?? '']),
  ])
}

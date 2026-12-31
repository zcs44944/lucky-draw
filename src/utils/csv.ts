export interface ParsedCsvRow {
  name: string
  department?: string
  employeeId?: string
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
  名字: 'name',
  员工姓名: 'name',
  department: 'department',
  dept: 'department',
  部门: 'department',
  所属部门: 'department',
  employeeid: 'employeeId',
  workid: 'employeeId',
  工号: 'employeeId',
  员工号: 'employeeId',
  员工工号: 'employeeId',
  员工编号: 'employeeId',
}

/** 表头大小写、空格、下划线宽松匹配（如 Employee ID / employee_id / 工号 都能识别） */
export function matchRosterHeader(header: string): keyof ParsedCsvRow | undefined {
  return HEADER_ALIASES[header.toLowerCase().replace(/[\s_-]+/g, '').trim()]
}

/** 优先按 UTF-8 严格解析；检测到非法字节序列（常见于 GBK）时明确提示 */
export function decodeCsvBuffer(buffer: ArrayBuffer): string {
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(buffer)
  } catch {
    throw new Error(GBK_HINT)
  }
}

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
  if (matrix.length === 0) return { rows: [], warnings: ['文件为空'], ignoredHeaders: [] }
  const headers = matrix[0]
  const columnMap: Partial<Record<keyof ParsedCsvRow, number>> = {}
  const ignoredHeaders: string[] = []
  headers.forEach((header, index) => {
    const key = matchRosterHeader(header)
    if (key && columnMap[key] === undefined) columnMap[key] = index
    else ignoredHeaders.push(header)
  })
  if (columnMap.name === undefined) {
    return { rows: [], warnings: ['未找到姓名列（name / 姓名）'], ignoredHeaders }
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

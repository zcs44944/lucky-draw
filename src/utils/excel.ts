import * as XLSX from 'xlsx'
import { decodeCsvBuffer, parseParticipantsCsv, type CsvPreview, type ParsedCsvRow } from '@/utils/csv'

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
}

/** 支持 CSV（UTF-8 / GBK 检测）与 Excel（.xlsx / .xls）导入 */
export function parseRosterFile(buffer: ArrayBuffer, filename: string): CsvPreview {
  if (/\.xlsx?$/i.test(filename)) {
    const workbook = XLSX.read(buffer, { type: 'array' })
    const sheet = workbook.Sheets[workbook.SheetNames[0]]
    if (!sheet) return { rows: [], warnings: ['表格为空'], ignoredHeaders: [] }
    const matrix = XLSX.utils.sheet_to_json<string[]>(sheet, { header: 1, defval: '' })
    const cleaned = matrix.map((row) => row.map((cell) => String(cell ?? '').trim()))
    const nonEmpty = cleaned.filter((row) => row.some((cell) => cell !== ''))
    if (nonEmpty.length === 0) return { rows: [], warnings: ['表格为空'], ignoredHeaders: [] }
    return interpretSheet(nonEmpty)
  }
  return parseParticipantsCsv(decodeCsvBuffer(buffer))
}

function interpretSheet(matrix: string[][]): CsvPreview {
  const headers = matrix[0]
  const columnMap: Partial<Record<keyof ParsedCsvRow, number>> = {}
  const ignoredHeaders: string[] = []
  headers.forEach((h, i) => {
    const key = HEADER_ALIASES[h.toLowerCase().trim()]
    if (key && columnMap[key] === undefined) columnMap[key] = i
    else if (i > 0 || !key) ignoredHeaders.push(h)
  })
  const hasHeader = columnMap.name !== undefined
  const warnings: string[] = []
  const rows: ParsedCsvRow[] = []
  const seen = new Set<string>()
  const startRow = hasHeader ? 1 : 0
  for (let r = startRow; r < matrix.length; r++) {
    const cells = matrix[r]
    const name = hasHeader ? (cells[columnMap.name!] ?? '').trim() : (cells[0] ?? '').trim()
    if (!name) continue
    if (seen.has(name)) {
      warnings.push(`第 ${r + 1} 行「${name}」重复，已跳过`)
      continue
    }
    seen.add(name)
    const department = hasHeader && columnMap.department !== undefined ? (cells[columnMap.department] ?? '').trim() : ''
    const employeeId = hasHeader && columnMap.employeeId !== undefined ? (cells[columnMap.employeeId] ?? '').trim() : ''
    rows.push({ name, ...(department ? { department } : {}), ...(employeeId ? { employeeId } : {}) })
  }
  if (!hasHeader) warnings.unshift('未识别到姓名表头，已默认读取第一列作为姓名')
  return { rows, warnings, ignoredHeaders: hasHeader ? ignoredHeaders : [] }
}

import { describe, expect, it } from 'vitest'
import * as XLSX from 'xlsx'
import { parseRosterFile } from '@/utils/excel'

function makeXlsx(rows: string[][]): ArrayBuffer {
  const sheet = XLSX.utils.aoa_to_sheet(rows)
  const book = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(book, sheet, 'Sheet1')
  return XLSX.write(book, { bookType: 'xlsx', type: 'array' }) as ArrayBuffer
}

describe('excel roster import', () => {
  it('识别中英文表头并忽略未知列', () => {
    const buf = makeXlsx([
      ['姓名', '部门', '工号', '备注'],
      ['张三', '研发部', 'E001', '忽略'],
      ['李四', '产品部', 'E002', '忽略'],
    ])
    const preview = parseRosterFile(buf, '名单.xlsx')
    expect(preview.rows).toEqual([
      { name: '张三', department: '研发部', employeeId: 'E001' },
      { name: '李四', department: '产品部', employeeId: 'E002' },
    ])
    expect(preview.ignoredHeaders).toContain('备注')
  })

  it('无表头时默认读取第一列作为姓名并去重', () => {
    const buf = makeXlsx([['张三'], ['李四'], ['张三']])
    const preview = parseRosterFile(buf, 'names.xlsx')
    expect(preview.rows.map((r) => r.name)).toEqual(['张三', '李四'])
    expect(preview.warnings.length).toBeGreaterThan(0)
  })
})

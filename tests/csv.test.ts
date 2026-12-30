import { describe, expect, it } from 'vitest'
import { decodeCsvBuffer, GBK_HINT, parseParticipantsCsv, toCsv } from '@/utils/csv'

describe('csv', () => {
  it('24. 表头 Name / name / NAME 均识别为 name；Department / department 同理', () => {
    for (const header of ['Name', 'name', 'NAME']) {
      const preview = parseParticipantsCsv(`${header},Department,EmployeeId\n张三,研发,E001`)
      expect(preview.rows).toEqual([{ name: '张三', department: '研发', employeeId: 'E001' }])
      expect(preview.warnings).toEqual([])
    }
    const lower = parseParticipantsCsv('name,department\n李四,产品')
    expect(lower.rows[0]).toEqual({ name: '李四', department: '产品' })
  })

  it('25. 无法识别的列忽略且不报错', () => {
    const preview = parseParticipantsCsv('Name,UnknownColumn,部门\n王五,随便,设计')
    expect(preview.rows).toEqual([{ name: '王五', department: '设计' }])
    expect(preview.ignoredHeaders).toEqual(['UnknownColumn'])
    expect(preview.warnings).toEqual([])
  })

  it('26. GBK 编码文件（非法 UTF-8 字节序列）给出明确提示，不静默乱码导入', () => {
    // GBK 中文 "姓名" 字节序列在 UTF-8 下非法
    const gbkBytes = new Uint8Array([0xd0, 0xd5, 0xc3, 0xfb, 0x2c, 0xd0, 0xd5, 0xc3, 0xfb])
    expect(() => decodeCsvBuffer(gbkBytes.buffer)).toThrow(GBK_HINT)
  })

  it('27. 导出 CSV 首字符为 \\uFEFF（BOM）且正确转义引号', () => {
    const csv = toCsv([
      ['name', 'department'],
      ['张三', '研发,一组'],
      ['"李四"', '产品'],
    ])
    expect(csv.startsWith('\uFEFF')).toBe(true)
    expect(csv).toContain('"研发,一组"')
    expect(csv).toContain('"""李四"""')
  })

  it('空行、重复姓名与权重异常写入 warnings，不崩溃', () => {
    const preview = parseParticipantsCsv('name,weight\n张三,0.5\n张三,2\n,1\n李四,abc')
    expect(preview.rows).toHaveLength(2)
    expect(preview.rows[0].weight).toBe(0.5)
    expect(preview.warnings.length).toBeGreaterThanOrEqual(2)
  })
})

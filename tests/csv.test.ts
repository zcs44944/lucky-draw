import { describe, expect, it } from 'vitest'
import { decodeCsvBuffer, GBK_HINT, parseParticipantsCsv, toCsv } from '@/utils/csv'

describe('csv', () => {
  it('表头 Name / name / NAME 均识别为 name；Department / department 同理', () => {
    for (const header of ['Name', 'name', 'NAME']) {
      const preview = parseParticipantsCsv(`${header},Department,EmployeeId\n张三,研发部,E001`)
      expect(preview.rows).toEqual([{ name: '张三', department: '研发部', employeeId: 'E001' }])
      expect(preview.warnings).toEqual([])
    }
    const lower = parseParticipantsCsv('name,department\n李四,产品部')
    expect(lower.rows[0]).toEqual({ name: '李四', department: '产品部' })
  })

  it('无法识别的列忽略且不报错', () => {
    const preview = parseParticipantsCsv('Name,未知列,部门\n王五,随便,设计部')
    expect(preview.rows).toEqual([{ name: '王五', department: '设计部' }])
    expect(preview.ignoredHeaders).toEqual(['未知列'])
    expect(preview.warnings).toEqual([])
  })

  it('GBK 编码文件（非法 UTF-8 字节序列）给出明确提示，不静默乱码导入', () => {
    const gbkBytes = new Uint8Array([0xd0, 0xd5, 0xc3, 0xfb, 0x2c, 0xd0, 0xd5, 0xc3, 0xfb])
    expect(() => decodeCsvBuffer(gbkBytes.buffer)).toThrow(GBK_HINT)
  })

  it('导出 CSV 首字符为 \\uFEFF（BOM）且正确转义引号', () => {
    const csv = toCsv([
      ['name', 'department'],
      ['张三', '研发部,一组'],
      ['"李四"', '产品部'],
    ])
    expect(csv.startsWith('\uFEFF')).toBe(true)
    expect(csv).toContain('"研发部,一组"')
    expect(csv).toContain('"""李四"""')
  })

  it('空行、重复姓名写入 warnings，不崩溃', () => {
    const preview = parseParticipantsCsv('name\n张三\n张三\n,1\n李四')
    expect(preview.rows).toHaveLength(2)
    expect(preview.warnings.length).toBeGreaterThanOrEqual(2)
  })
})

import { beforeEach, describe, expect, it } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { roundWinnerRows } from '@/utils/io'
import type { DrawResult } from '@/types'

describe('本轮奖项小名单导出', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
  })

  it('按当前奖项生成带姓名、部门、工号的名单行', () => {
    const result: DrawResult = {
      prizeId: 'p2',
      prizeName: '二等奖',
      timestamp: new Date('2026-12-31T10:00:00').getTime(),
      winners: [
        { id: '1', name: '张三', department: '研发部', employeeId: 'E1001', isFixed: false },
        { id: '2', name: '李四', employeeId: 'E1002', isFixed: true },
        { id: '3', name: '王五', department: '设计部', isFixed: false },
      ],
    }
    const rows = roundWinnerRows(result, '蓝牙耳机')
    expect(rows[0]).toEqual(['序号', '姓名', '部门', '工号', '奖项', '奖品', '时间', '是否内定'])
    expect(rows).toHaveLength(4)
    expect(rows[1]).toEqual([1, '张三', '研发部', 'E1001', '二等奖', '蓝牙耳机', expect.any(String), '否'])
    expect(rows[2]?.slice(1, 6)).toEqual(['李四', '', 'E1002', '二等奖', '蓝牙耳机'])
    expect(rows[2]?.[7]).toBe('是')
    expect(rows[3]?.slice(1, 6)).toEqual(['王五', '设计部', '', '二等奖', '蓝牙耳机'])
  })
})

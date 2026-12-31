import { beforeEach, describe, expect, it } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { parseBatchEntries, useParticipantStore } from '@/stores/participant'

describe('人员名单：姓名 / 部门 / 工号', () => {
  beforeEach(() => {
    localStorage.clear()
    setActivePinia(createPinia())
  })

  it('手动添加时可同时保存部门与工号，并持久化到本地存储', () => {
    const store = useParticipantStore()
    const p = store.add({ name: '张三', department: '研发部', employeeId: 'E1001' })
    expect(p).toMatchObject({ name: '张三', department: '研发部', employeeId: 'E1001' })
    const saved = JSON.parse(localStorage.getItem('luckydraw:participants') ?? '[]')
    expect(saved[0].employeeId).toBe('E1001')

    // 仅填姓名也能正常添加，不产生空字段
    const onlyName = store.add({ name: '李四', department: '  ', employeeId: '' })
    expect(onlyName?.department).toBeUndefined()
    expect(onlyName?.employeeId).toBeUndefined()
  })

  it('编辑可补充或清空部门与工号，重名会被拒绝', () => {
    const store = useParticipantStore()
    const a = store.add({ name: '张三' })!
    store.add({ name: '李四', department: '市场部', employeeId: 'E1002' })

    expect(store.update(a.id, { department: '研发部', employeeId: ' E1001 ' })).toBe(true)
    expect(store.items[0]).toMatchObject({ name: '张三', department: '研发部', employeeId: 'E1001' })

    // 清空选填字段
    store.update(a.id, { department: '', employeeId: '' })
    expect(store.items[0].department).toBeUndefined()
    expect(store.items[0].employeeId).toBeUndefined()

    expect(() => store.update(a.id, { name: '李四' })).toThrow('该姓名已存在')
    expect(() => store.update(a.id, { name: '  ' })).toThrow('姓名不能为空')
    expect(store.items[0].name).toBe('张三')
    expect(store.update('not-exist', { name: '王五' })).toBe(false)
  })
})

describe('批量粘贴解析（姓名 / 部门 / 工号）', () => {
  beforeEach(() => {
    localStorage.clear()
    setActivePinia(createPinia())
  })

  it('支持从 Excel 复制的 Tab 多列格式（每行一人，含部门与工号）', () => {
    const raw = ['张伟\t研发部\tRD001', '王芳\t市场部\tMK001', '李强\t销售部\tSL001'].join('\n')
    expect(parseBatchEntries(raw)).toEqual([
      { name: '张伟', department: '研发部', employeeId: 'RD001' },
      { name: '王芳', department: '市场部', employeeId: 'MK001' },
      { name: '李强', department: '销售部', employeeId: 'SL001' },
    ])
  })

  it('支持表头且列顺序可调整，缺省列留空也能识别，自动去重', () => {
    const raw = ['工号\t姓名\t部门', 'RD001\t张伟\t研发部', 'RD002\t张伟\t研发部', 'MK001\t王芳\t'].join('\n')
    expect(parseBatchEntries(raw)).toEqual([
      { name: '张伟', department: '研发部', employeeId: 'RD001' },
      { name: '王芳', employeeId: 'MK001' },
    ])
  })

  it('兼容逗号表格行与旧版纯姓名粘贴', () => {
    expect(parseBatchEntries('张伟,研发部,RD001')).toEqual([{ name: '张伟', department: '研发部', employeeId: 'RD001' }])
    expect(parseBatchEntries('姓名,部门,工号\n李四,市场部,MK001')).toEqual([
      { name: '李四', department: '市场部', employeeId: 'MK001' },
    ])
    expect(parseBatchEntries('张三，李四、王五\n赵六；钱七')).toEqual([
      { name: '张三' },
      { name: '李四' },
      { name: '王五' },
      { name: '赵六' },
      { name: '钱七' },
    ])
  })

  it('批量添加保持去重，已存在同名人员会补全缺失的部门与工号', () => {
    const store = useParticipantStore()
    store.add({ name: '张伟' })
    const first = store.addBatch('张伟\t研发部\tRD001\n王芳\t市场部\tMK001')
    expect(first).toEqual({ added: 1, updated: 1 })
    expect(store.items).toHaveLength(2)
    expect(store.items[0]).toMatchObject({ name: '张伟', department: '研发部', employeeId: 'RD001' })
    expect(store.items[1]).toMatchObject({ name: '王芳', department: '市场部', employeeId: 'MK001' })

    const second = store.addBatch('王芳\t市场部\tMK001')
    expect(second).toEqual({ added: 0, updated: 0 })
    expect(store.items).toHaveLength(2)
  })
})

import { beforeEach, describe, expect, it } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { useParticipantStore } from '@/stores/participant'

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

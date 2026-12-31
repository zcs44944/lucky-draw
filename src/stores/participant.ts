import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import type { Participant } from '@/types'
import { getLocal, setLocal } from '@/composables/useStorage'
import { parseParticipants, participantSchema } from '@/utils/validator'
import { z } from 'zod'

export function makeId(prefix = 'id'): string {
  const bytes = crypto.getRandomValues(new Uint8Array(8))
  return `${prefix}-${Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('')}`
}

/** 批量粘贴清洗：换行 / 空格 / 逗号 / 顿号 / 分号 / 制表符分隔，自动去重 */
export function parseBatchNames(raw: string): string[] {
  const parts = raw
    .split(/[\n\r,，、;；\t]+/)
    .map((s) => s.trim().replace(/\s+/g, ' '))
    .filter(Boolean)
  return [...new Set(parts)]
}

export const useParticipantStore = defineStore('participant', () => {
  const items = ref<Participant[]>([])

  function load(): void {
    items.value = getLocal('participants', z.array(participantSchema)) ?? []
  }

  function save(): void {
    setLocal('participants', items.value)
  }

  function add(raw: Omit<Participant, 'id'> & { id?: string }): Participant | null {
    const name = raw.name.trim()
    if (!name) return null
    if (items.value.some((p) => p.name === name)) return null
    const person: Participant = {
      id: raw.id ?? makeId('p'),
      name,
      ...(raw.department?.trim() ? { department: raw.department.trim() } : {}),
      ...(raw.employeeId?.trim() ? { employeeId: raw.employeeId.trim() } : {}),
    }
    items.value.push(person)
    save()
    return person
  }

  function addBatch(raw: string): number {
    let added = 0
    for (const name of parseBatchNames(raw)) {
      if (add({ name })) added++
    }
    return added
  }

  /** 修改人员信息（姓名 / 部门 / 工号）；姓名不能改重，空字符串表示清空该选填字段 */
  function update(
    id: string,
    patch: Partial<Pick<Participant, 'name' | 'department' | 'employeeId'>>,
  ): boolean {
    const target = items.value.find((p) => p.id === id)
    if (!target) return false
    if (patch.name !== undefined) {
      const nextName = patch.name.trim()
      if (!nextName) throw new Error('姓名不能为空')
      if (items.value.some((p) => p.id !== id && p.name === nextName)) throw new Error('该姓名已存在')
      target.name = nextName
    }
    if (patch.department !== undefined) {
      const nextDept = patch.department.trim()
      if (nextDept) target.department = nextDept
      else delete target.department
    }
    if (patch.employeeId !== undefined) {
      const nextNo = patch.employeeId.trim()
      if (nextNo) target.employeeId = nextNo
      else delete target.employeeId
    }
    save()
    return true
  }

  function remove(id: string): void {
    items.value = items.value.filter((p) => p.id !== id)
    save()
  }

  function removeMany(ids: readonly string[]): void {
    const set = new Set(ids)
    items.value = items.value.filter((p) => !set.has(p.id))
    save()
  }

  function clear(): void {
    items.value = []
    save()
  }

  function replaceAll(next: Participant[]): void {
    items.value = [...next]
    save()
  }

  function reset(): void {
    items.value = []
  }

  return {
    items,
    totalCount: computed(() => items.value.length),
    load,
    save,
    add,
    addBatch,
    update,
    remove,
    removeMany,
    clear,
    replaceAll,
    reset,
    parseParticipants,
  }
})

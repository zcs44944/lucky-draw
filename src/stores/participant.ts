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

/** 批量粘贴清洗：换行 / 逗号 / 顿号分隔，自动去空白与去重 */
export function parseBatchNames(raw: string): string[] {
  const parts = raw
    .split(/[\n\r,，、;；]+/)
    .map((s) => s.trim().replace(/\s+/g, ' '))
    .filter(Boolean)
  return [...new Set(parts)]
}

export const useParticipantStore = defineStore('participant', () => {
  const items = ref<Participant[]>([])

  function load(): void {
    const data = getLocal('participants', z.array(participantSchema))
    items.value = data ?? []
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
      ...(typeof raw.weight === 'number' && raw.weight > 0 ? { weight: raw.weight } : {}),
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
    remove,
    removeMany,
    clear,
    replaceAll,
    reset,
    parseParticipants,
  }
})

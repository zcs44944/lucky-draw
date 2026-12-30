import { ref } from 'vue'
import { defineStore } from 'pinia'
import type { DrawResult, HistoryEntry, Prize } from '@/types'
import { getLocal, setLocal } from '@/composables/useStorage'
import { historyEntrySchema } from '@/utils/validator'
import { z } from 'zod'

export const useDrawHistoryStore = defineStore('drawHistory', () => {
  const items = ref<HistoryEntry[]>([])

  function load(): void {
    items.value = getLocal('history', z.array(historyEntrySchema)) ?? []
  }

  function save(): void {
    setLocal('history', items.value)
  }

  /** 历史是不可回溯快照：isFixed 等字段原样写入，后续配置变更不改写 */
  function add(result: DrawResult, prize: Prize, activityName: string): HistoryEntry {
    const entry: HistoryEntry = {
      ...result,
      prizeDescription: prize.description,
      activityName,
    }
    items.value.unshift(entry)
    save()
    return entry
  }

  function remove(id: string): void {
    items.value = items.value.filter((e) => !isSameEntry(e, id))
    save()
  }

  function clear(): void {
    items.value = []
    save()
  }

  function reset(): void {
    items.value = []
  }

  return { items, add, remove, clear, reset, load, save }
})

function isSameEntry(entry: HistoryEntry, id: string): boolean {
  return `${entry.prizeId}:${entry.timestamp}` === id
}

export function historyId(entry: HistoryEntry): string {
  return `${entry.prizeId}:${entry.timestamp}`
}

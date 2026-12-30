import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import type { Prize } from '@/types'
import { getLocal, setLocal } from '@/composables/useStorage'
import { z } from 'zod'
import { prizeSchema } from '@/utils/validator'
import { makeId } from '@/stores/participant'

const prizeListSchema = z.array(prizeSchema)

export const usePrizeStore = defineStore('prize', () => {
  const items = ref<Prize[]>([])
  const sorted = computed(() => [...items.value].sort((a, b) => a.order - b.order))

  function load(): void {
    items.value = getLocal('prizes', prizeListSchema) ?? []
  }

  function save(): void {
    setLocal('prizes', items.value)
  }

  function add(input: Omit<Prize, 'id' | 'order'> & { id?: string; order?: number }): Prize {
    const prize: Prize = {
      id: input.id ?? makeId('prize'),
      name: input.name.trim(),
      description: input.description.trim(),
      count: Math.max(1, Math.floor(input.count)),
      order: input.order ?? items.value.length,
    }
    items.value.push(prize)
    normalizeOrder()
    save()
    return prize
  }

  function update(id: string, patch: Partial<Omit<Prize, 'id'>>): void {
    const target = items.value.find((p) => p.id === id)
    if (!target) return
    Object.assign(target, patch)
    target.count = Math.max(1, Math.floor(target.count))
    save()
  }

  function remove(id: string): void {
    items.value = items.value.filter((p) => p.id !== id)
    normalizeOrder()
    save()
  }

  /** 调整排名：先上移 / 下移或拖拽排序 */
  function reorder(fromId: string, toId: string): void {
    const list = sorted.value
    const from = list.findIndex((p) => p.id === fromId)
    const to = list.findIndex((p) => p.id === toId)
    if (from < 0 || to < 0 || from === to) return
    const [moved] = list.splice(from, 1)
    list.splice(to, 0, moved)
    list.forEach((p, index) => (p.order = index))
    items.value = list
    save()
  }

  function move(id: string, delta: -1 | 1): void {
    const list = sorted.value
    const index = list.findIndex((p) => p.id === id)
    const target = index + delta
    if (index < 0 || target < 0 || target >= list.length) return
    reorder(id, list[target].id)
  }

  function normalizeOrder(): void {
    sorted.value.forEach((p, index) => (p.order = index))
  }

  function replaceAll(next: Prize[]): void {
    items.value = [...next]
    normalizeOrder()
    save()
  }

  function reset(): void {
    items.value = []
  }

  return { items, sorted, load, save, add, update, remove, reorder, move, replaceAll, reset }
})

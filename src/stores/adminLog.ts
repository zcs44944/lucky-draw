import { ref } from 'vue'
import { defineStore } from 'pinia'
import type { AdminAction, AdminLog } from '@/types'
import { getLocal, setLocal } from '@/composables/useStorage'
import { adminLogSchema } from '@/utils/validator'
import { z } from 'zod'
import { makeId } from '@/stores/participant'

/**
 * 审计日志：只记录名单变更（fixedMap / excludeMap），不记录开关与密钥变更。
 * 仅保存在本地浏览器，无签名、无防篡改机制，不构成强证据。
 */
export const useAdminLogStore = defineStore('adminLog', () => {
  const items = ref<AdminLog[]>([])

  function load(): void {
    items.value = getLocal('adminLog', z.array(adminLogSchema)) ?? []
  }

  function save(): void {
    setLocal('adminLog', items.value)
  }

  function record(action: AdminAction, prizeKey: string, participantIds: string[]): void {
    if (participantIds.length === 0) return
    items.value.unshift({
      id: makeId('log'),
      action,
      prizeKey,
      participantIds: [...participantIds],
      time: Date.now(),
    })
    if (items.value.length > 500) items.value = items.value.slice(0, 500)
    save()
  }

  function clear(): void {
    items.value = []
    save()
  }

  function reset(): void {
    items.value = []
  }

  return { items, record, clear, reset, load, save }
})

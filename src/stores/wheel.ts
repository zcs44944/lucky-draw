import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import { z } from 'zod'
import type { WheelGift, WheelRecord, WheelSettings, WheelSlice } from '@/types'
import { getLocal, setLocal } from '@/composables/useStorage'
import { makeId } from '@/stores/participant'
import {
  DEFAULT_WHEEL_SETTINGS,
  wheelGiftSchema,
  wheelRecordSchema,
  wheelSettingsSchema,
} from '@/utils/validator'

const GIFTS_KEY = 'luckydraw:wheel-gifts'

const DEFAULT_GIFTS: Array<Omit<WheelGift, 'id'>> = [
  { name: '蓝牙耳机', emoji: '🎧', total: 1, remaining: 1 },
  { name: '充电宝', emoji: '🔋', total: 2, remaining: 2 },
  { name: '保温杯', emoji: '☕', total: 2, remaining: 2 },
  { name: '幸运礼盒', emoji: '🎁', total: 3, remaining: 3 },
]

/** 转盘完全独立的数据仓库：不占名单抽奖名额、不混入名单中奖榜 */
export const useWheelStore = defineStore('wheel', () => {
  const gifts = ref<WheelGift[]>([])
  const history = ref<WheelRecord[]>([])
  const settings = ref<WheelSettings>({ ...DEFAULT_WHEEL_SETTINGS })
  const loaded = ref(false)

  function saveGifts(): void {
    setLocal('wheel-gifts', gifts.value)
  }
  function saveHistory(): void {
    setLocal('wheel-history', history.value)
  }
  function saveSettings(): void {
    setLocal('wheel-settings', settings.value)
  }

  function load(): void {
    if (loaded.value) return
    const hasGiftsKey = localStorage.getItem(GIFTS_KEY) !== null
    if (!hasGiftsKey) {
      gifts.value = DEFAULT_GIFTS.map((g) => ({ ...g, id: makeId('gift') }))
      saveGifts()
    } else {
      gifts.value = getLocal('wheel-gifts', z.array(wheelGiftSchema)) ?? []
    }
    history.value = getLocal('wheel-history', z.array(wheelRecordSchema)) ?? []
    settings.value = {
      ...DEFAULT_WHEEL_SETTINGS,
      ...(getLocal('wheel-settings', z.record(z.string(), z.unknown())) ?? {}),
    }
    const parsedSettings = wheelSettingsSchema.safeParse(settings.value)
    if (parsedSettings.success) settings.value = parsedSettings.data
    loaded.value = true
  }

  const totalRemaining = computed(() => gifts.value.reduce((sum, g) => sum + g.remaining, 0))
  const totalStock = computed(() => gifts.value.reduce((sum, g) => sum + g.total, 0))

  function addGift(input: { name: string; emoji?: string; total: number }): void {
    const name = input.name.trim()
    if (!name) throw new Error('请填写礼物名称')
    const total = Math.max(1, Math.floor(input.total))
    if (gifts.value.length >= 24) throw new Error('转盘最多添加 24 种礼物')
    gifts.value.push({ id: makeId('gift'), name, emoji: input.emoji?.trim() || '🎁', total, remaining: total })
    saveGifts()
  }

  function updateGift(id: string, patch: { name?: string; emoji?: string; total?: number }): void {
    const target = gifts.value.find((g) => g.id === id)
    if (!target) return
    if (patch.name !== undefined) {
      if (!patch.name.trim()) throw new Error('礼物名称不能为空')
      target.name = patch.name.trim()
    }
    if (patch.emoji !== undefined) target.emoji = patch.emoji.trim() || '🎁'
    if (patch.total !== undefined) {
      const nextTotal = Math.max(1, Math.floor(patch.total))
      target.remaining = Math.max(0, Math.min(nextTotal, target.remaining + (nextTotal - target.total)))
      target.total = nextTotal
    }
    saveGifts()
  }

  function removeGift(id: string): void {
    gifts.value = gifts.value.filter((g) => g.id !== id)
    saveGifts()
  }

  function updateSettings(patch: Partial<WheelSettings>): void {
    settings.value = { ...settings.value, ...patch }
    const parsed = wheelSettingsSchema.safeParse(settings.value)
    if (parsed.success) settings.value = parsed.data
    saveSettings()
  }

  /** 转盘停稳后入账：扣减对应礼物 1 份库存，并写入独立转盘记录；奖池抽空后拒绝再产生任何记录 */
  function commitResult(slice: WheelSlice, playerName?: string): WheelRecord {
    if (totalRemaining.value <= 0) {
      throw new Error('奖池已抽完，请先补满礼物库存')
    }
    if (slice.giftId) {
      const gift = gifts.value.find((g) => g.id === slice.giftId)
      if (!gift || gift.remaining <= 0) {
        throw new Error(`「${slice.label}」库存已不足，请重置转盘库存`)
      }
      gift.remaining -= 1
      saveGifts()
    }
    const trimmedPlayer = playerName?.trim()
    const record: WheelRecord = {
      id: makeId('wheel'),
      giftId: slice.giftId,
      giftName: slice.label,
      emoji: slice.emoji,
      ...(trimmedPlayer && settings.value.recordPlayer ? { playerName: trimmedPlayer } : {}),
      timestamp: Date.now(),
    }
    history.value.unshift(record)
    saveHistory()
    return record
  }

  function refillStock(): void {
    gifts.value.forEach((g) => (g.remaining = g.total))
    saveGifts()
  }

  function clearHistory(): void {
    history.value = []
    saveHistory()
  }

  function resetStockAndHistory(): void {
    refillStock()
    clearHistory()
  }

  function clearAll(): void {
    gifts.value = []
    history.value = []
    saveGifts()
    saveHistory()
  }

  /** 一键清除全部本地数据后同步清空内存，不向 localStorage 写回默认值 */
  function resetMemory(): void {
    gifts.value = []
    history.value = []
    settings.value = { ...DEFAULT_WHEEL_SETTINGS }
    loaded.value = true
  }

  return {
    gifts,
    history,
    settings,
    totalRemaining,
    totalStock,
    load,
    addGift,
    updateGift,
    removeGift,
    updateSettings,
    commitResult,
    refillStock,
    clearHistory,
    resetStockAndHistory,
    clearAll,
    resetMemory,
  }
})

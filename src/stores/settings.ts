import { ref } from 'vue'
import { defineStore } from 'pinia'
import type { AppSettings } from '@/types'
import { getLocal, setLocal } from '@/composables/useStorage'
import { DEFAULT_SETTINGS, migrateSettings } from '@/utils/validator'

export const useSettingsStore = defineStore('settings', () => {
  const settings = ref<AppSettings>({ ...DEFAULT_SETTINGS, fixedMap: {} })
  const versionMismatch = ref(false)

  function load(): void {
    const data = getLocal('settings', zDefault())
    if (data) settings.value = migrateSettings(data)
  }

  function save(): void {
    setLocal('settings', settings.value)
  }

  function update(patch: Partial<AppSettings>): void {
    settings.value = { ...settings.value, ...patch }
    save()
  }

  /** 彻底关闭内定入口并清空内定名单 */
  function resetFixed(): void {
    update({ enableFixed: false, fixedMap: {} })
  }

  function reset(): void {
    settings.value = { ...DEFAULT_SETTINGS, fixedMap: {} }
  }

  return { settings, versionMismatch, load, save, update, resetFixed, reset }
})

// 读回允许任意旧版字段，随后由 migrateSettings 统一升级
import { z } from 'zod'
function zDefault() {
  return z.record(z.string(), z.unknown())
}

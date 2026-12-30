import { ref } from 'vue'
import { defineStore } from 'pinia'
import type { AppSettings } from '@/types'
import { getLocal, setLocal } from '@/composables/useStorage'
import { DEFAULT_SETTINGS, settingsSchema } from '@/utils/validator'

export const useSettingsStore = defineStore('settings', () => {
  const settings = ref<AppSettings>({ ...DEFAULT_SETTINGS, fixedMap: {}, excludeMap: {} })
  const versionMismatch = ref(false)

  function load(): void {
    const data = getLocal('settings', settingsSchema)
    if (data) settings.value = { ...DEFAULT_SETTINGS, ...data }
  }

  function save(): void {
    setLocal('settings', settings.value)
  }

  function update(patch: Partial<AppSettings>): void {
    settings.value = { ...settings.value, ...patch }
    save()
  }

  /** 一键清空 adminSecret 并关闭全部定向入口，避免残留明文密钥 */
  function resetAdminSecret(): void {
    update({ adminSecret: '', enableAdmin: false, enableLogoTapEntry: false })
  }

  function reset(): void {
    settings.value = { ...DEFAULT_SETTINGS, fixedMap: {}, excludeMap: {} }
  }

  return { settings, versionMismatch, load, save, update, resetAdminSecret, reset }
})

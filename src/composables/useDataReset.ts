import {
  ASSETS_DB,
  deleteDatabase,
  idbKeys,
  prefixKeys,
  SNAPSHOTS_DB,
} from '@/composables/useStorage'
import { useParticipantStore } from '@/stores/participant'
import { usePrizeStore } from '@/stores/prize'
import { useDrawHistoryStore } from '@/stores/drawHistory'
import { useAdminLogStore } from '@/stores/adminLog'
import { useSettingsStore } from '@/stores/settings'
import { useDrawStore } from '@/stores/draw'
import { useWheelStore } from '@/stores/wheel'
import { useAudio } from '@/composables/useAudio'
import { useIntro } from '@/composables/useIntro'

export interface ClearResult {
  localStorageKeys: number
  assets: number
  snapshots: number
  participants: number
  prizes: number
  history: number
  adminLogs: number
}

/**
 * 一键清除全部本地数据：
 * 严格限定 luckydraw: 前缀 key 与两个指定 IndexedDB，禁止 localStorage.clear()；
 * deleteDatabase 带 5 秒 onblocked 超时兜底；失败明确报错，不静默吞异常。
 */
export async function clearAllData(): Promise<ClearResult> {
  const result: ClearResult = {
    localStorageKeys: prefixKeys().length,
    assets: (await idbKeys(ASSETS_DB)).length,
    snapshots: (await idbKeys(SNAPSHOTS_DB)).length,
    participants: useParticipantStore().items.length,
    prizes: usePrizeStore().items.length,
    history: useDrawHistoryStore().items.length,
    adminLogs: useAdminLogStore().items.length,
  }

  for (const key of prefixKeys()) {
    localStorage.removeItem(key)
  }
  await deleteDatabase(ASSETS_DB)
  await deleteDatabase(SNAPSHOTS_DB)

  useAudio().dispose()
  useParticipantStore().reset()
  usePrizeStore().reset()
  useDrawHistoryStore().reset()
  useAdminLogStore().reset()
  useSettingsStore().reset()
  useDrawStore().reset()
  useWheelStore().resetMemory()
  useIntro().resetIntroState()
  document.documentElement.setAttribute('data-theme', useSettingsStore().settings.theme)
  document.documentElement.style.removeProperty('--color-primary')

  return result
}

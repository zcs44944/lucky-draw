import { ref, watch } from 'vue'
import { useSettingsStore } from '@/stores/settings'
import { ASSETS_DB, idbDelete, idbGet, idbPut } from '@/composables/useStorage'
import { makeId } from '@/stores/participant'

export const INTRO_VIDEO_MAX_BYTES = 80 * 1024 * 1024

/** 本次打开页面后是否已经看过开场：内存级，一页只播一次，从设置返回不重复播放 */
const introDismissed = ref(false)

/** 全局共享的自定义开场视频 ObjectURL */
const sharedIntroVideoUrl = ref<string | null>(null)
let loadedIntroKey: string | null | undefined

async function refreshSharedIntroVideo(key: string | undefined): Promise<void> {
  const normalized = key ?? null
  if (normalized === loadedIntroKey) return
  loadedIntroKey = normalized
  const prev = sharedIntroVideoUrl.value
  sharedIntroVideoUrl.value = null
  if (prev) URL.revokeObjectURL(prev)
  if (!normalized) return
  const blob = await idbGet<Blob>(ASSETS_DB, normalized).catch(() => null)
  if (loadedIntroKey !== normalized || !blob) return
  sharedIntroVideoUrl.value = URL.createObjectURL(blob)
}

/** 开场秀共享状态：内置主题开场 / 用户上传视频替换 / 本次会话只播一次 */
export function useIntro() {
  const settingsStore = useSettingsStore()

  watch(
    () => settingsStore.settings.introVideoKey,
    (key) => void refreshSharedIntroVideo(key),
    { immediate: true },
  )

  async function saveIntroVideo(file: File): Promise<string> {
    const isVideo =
      file.type.startsWith('video/') || /\.(mp4|webm|mov|m4v|ogv)$/i.test(file.name)
    if (!isVideo) throw new Error('请选择视频文件（推荐 MP4 / WebM）')
    if (file.size > INTRO_VIDEO_MAX_BYTES) throw new Error('开场视频不能超过 80MB，建议压缩后再上传')
    const key = makeId('intro')
    await idbPut(ASSETS_DB, key, file)
    const oldKey = settingsStore.settings.introVideoKey
    settingsStore.update({ introVideoKey: key, introVideoName: file.name, introEnabled: true })
    if (oldKey) await idbDelete(ASSETS_DB, oldKey).catch(() => undefined)
    return key
  }

  async function removeIntroVideo(): Promise<void> {
    const oldKey = settingsStore.settings.introVideoKey
    settingsStore.update({ introVideoKey: undefined, introVideoName: undefined })
    if (oldKey) await idbDelete(ASSETS_DB, oldKey).catch(() => undefined)
  }

  function markIntroSeen(): void {
    introDismissed.value = true
  }

  function resetIntroState(): void {
    introDismissed.value = false
  }

  return {
    introVideoUrl: sharedIntroVideoUrl,
    introDismissed,
    saveIntroVideo,
    removeIntroVideo,
    markIntroSeen,
    resetIntroState,
  }
}

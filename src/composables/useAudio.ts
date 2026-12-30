import { useSettingsStore } from '@/stores/settings'
import { ASSETS_DB, idbDelete, idbGet, idbPut } from '@/composables/useStorage'
import { makeId } from '@/stores/participant'
import { useToast } from '@/composables/useToast'

let ctx: AudioContext | null = null
let customPlayer: HTMLAudioElement | null = null
let activeUrl: string | null = null

function getContext(): AudioContext | null {
  if (typeof AudioContext === 'undefined') return null
  if (!ctx) ctx = new AudioContext()
  if (ctx.state === 'suspended') void ctx.resume().catch(() => undefined)
  return ctx
}

function tone(freq: number, duration: number, type: OscillatorType = 'sine'): void {
  const audioCtx = getContext()
  if (!audioCtx) return
  const osc = audioCtx.createOscillator()
  const gain = audioCtx.createGain()
  osc.type = type
  osc.frequency.value = freq
  gain.gain.setValueAtTime(0.12, audioCtx.currentTime)
  gain.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + duration)
  osc.connect(gain).connect(audioCtx.destination)
  osc.start()
  osc.stop(audioCtx.currentTime + duration)
}

/** 音效：支持上传自定义 MP3 作为抽奖配音，未上传时使用 Web Audio 程序合成音效（无版权风险） */
export function useAudio() {
  const settingsStore = useSettingsStore()
  const toast = useToast()

  async function startCustom(): Promise<boolean> {
    const key = settingsStore.settings.customAudioKey
    if (!key || !settingsStore.settings.audioEnabled) return false
    try {
      const blob = await idbGet<Blob>(ASSETS_DB, key)
      if (!blob) return false
      stopCustom()
      activeUrl = URL.createObjectURL(blob)
      customPlayer = new Audio(activeUrl)
      customPlayer.loop = true
      customPlayer.volume = 0.7
      await customPlayer.play()
      return true
    } catch {
      toast.push('点击页面任意位置以开启声音', 'info', 3000)
      return false
    }
  }

  function stopCustom(): void {
    if (customPlayer) {
      customPlayer.pause()
      customPlayer.src = ''
      customPlayer = null
    }
    if (activeUrl) {
      URL.revokeObjectURL(activeUrl)
      activeUrl = null
    }
  }

  function playTick(): void {
    if (!settingsStore.settings.audioEnabled || settingsStore.settings.customAudioKey) return
    try {
      tone(620, 0.05, 'triangle')
    } catch {
      // 自动播放被拦截时静默降级
    }
  }

  function playWin(): void {
    if (!settingsStore.settings.audioEnabled || settingsStore.settings.customAudioKey) return
    try {
      ;[523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
        window.setTimeout(() => tone(f, 0.35, 'sine'), i * 110)
      })
    } catch {
      // 忽略
    }
  }

  async function uploadMp3(file: File): Promise<void> {
    if (!/\.mp3$/i.test(file.name) && file.type !== 'audio/mpeg' && file.type !== 'audio/mp3') {
      throw new Error('只支持上传 mp3 文件')
    }
    if (file.size > 5 * 1024 * 1024) throw new Error('MP3 文件不能超过 5MB')
    const key = makeId('mp3')
    await idbPut(ASSETS_DB, key, file)
    const old = settingsStore.settings.customAudioKey
    settingsStore.update({ customAudioKey: key, audioEnabled: true })
    if (old) await idbDelete(ASSETS_DB, old).catch(() => undefined)
    await startCustom()
  }

  async function clearMp3(): Promise<void> {
    const key = settingsStore.settings.customAudioKey
    settingsStore.update({ customAudioKey: undefined })
    if (key) await idbDelete(ASSETS_DB, key).catch(() => undefined)
    stopCustom()
  }

  function dispose(): void {
    stopCustom()
    if (ctx) {
      void ctx.close().catch(() => undefined)
      ctx = null
    }
  }

  return { startCustom, stopCustom, playTick, playWin, uploadMp3, clearMp3, dispose }
}

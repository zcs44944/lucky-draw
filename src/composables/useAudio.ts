import { useSettingsStore } from '@/stores/settings'
import { ASSETS_DB, idbGet, idbPut } from '@/composables/useStorage'
import { makeId } from '@/stores/participant'
import { useToast } from '@/composables/useToast'

export type AudioKind = 'scrollTick' | 'winChime' | 'bgm'

const CUSTOM_KEYS: Record<AudioKind, string> = {
  scrollTick: 'luckydraw:audio:scrollTick',
  winChime: 'luckydraw:audio:winChime',
  bgm: 'luckydraw:audio:bgm',
}

let ctx: AudioContext | null = null
let bgmTimer: number | null = null
const activeUrls = new Set<string>()
const customPlayers = new Map<AudioKind, HTMLAudioElement>()

function getContext(): AudioContext | null {
  if (typeof AudioContext === 'undefined') return null
  if (!ctx) ctx = new AudioContext()
  if (ctx.state === 'suspended') void ctx.resume().catch(() => undefined)
  return ctx
}

function tone(freq: number, duration: number, volume: number, type: OscillatorType = 'sine'): void {
  const audioCtx = getContext()
  if (!audioCtx || volume <= 0) return
  const osc = audioCtx.createOscillator()
  const gain = audioCtx.createGain()
  osc.type = type
  osc.frequency.value = freq
  gain.gain.setValueAtTime(Math.max(0.0001, volume * 0.18), audioCtx.currentTime)
  gain.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + duration)
  osc.connect(gain).connect(audioCtx.destination)
  osc.start()
  osc.stop(audioCtx.currentTime + duration)
}

/** 默认音效全部由 Web Audio 程序合成，无版权风险 */
export function useAudio() {
  const settingsStore = useSettingsStore()
  const toast = useToast()

  function enabled(kind: AudioKind): boolean {
    const key = `luckydraw:audio:enabled:${kind}`
    const raw = localStorage.getItem(key)
    return settingsStore.settings.musicEnabled && (raw === null ? true : raw === 'true')
  }

  function setKindEnabled(kind: AudioKind, value: boolean): void {
    localStorage.setItem(`luckydraw:audio:enabled:${kind}`, String(value))
    if (kind === 'bgm' && !value) stopBgm()
  }

  async function playCustom(kind: AudioKind, loop = false): Promise<boolean> {
    const key = localStorage.getItem(CUSTOM_KEYS[kind])
    if (!key) return false
    try {
      const blob = await idbGet<Blob>(ASSETS_DB, key)
      if (!blob) return false
      const player = customPlayers.get(kind)
      if (player && !loop) {
        player.currentTime = 0
        await player.play()
        return true
      }
      const url = URL.createObjectURL(blob)
      activeUrls.add(url)
      const audio = new Audio(url)
      audio.loop = loop
      audio.volume = kind === 'bgm' ? settingsStore.settings.bgmVolume : settingsStore.settings.effectVolume
      customPlayers.set(kind, audio)
      await audio.play()
      return true
    } catch {
      toast.push('点击开启声音', 'info', 2500)
      return true
    }
  }

  async function playTick(): Promise<void> {
    if (!enabled('scrollTick')) return
    if (await playCustom('scrollTick')) return
    try {
      tone(520, 0.06, settingsStore.settings.effectVolume, 'triangle')
    } catch {
      toast.push('点击开启声音', 'info', 2500)
    }
  }

  async function playWin(): Promise<void> {
    if (!enabled('winChime')) return
    if (await playCustom('winChime')) return
    try {
      ;[523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
        window.setTimeout(() => tone(freq, 0.32, settingsStore.settings.effectVolume, 'sine'), i * 110)
      })
    } catch {
      toast.push('点击开启声音', 'info', 2500)
    }
  }

  function startBgm(): void {
    if (!enabled('bgm') || bgmTimer !== null) return
    void (async () => {
      if (await playCustom('bgm', true)) return
      const notes = [261.63, 329.63, 392.0, 523.25]
      let step = 0
      bgmTimer = window.setInterval(() => {
        tone(notes[step++ % notes.length], 0.45, settingsStore.settings.bgmVolume * 0.5, 'sine')
      }, 900)
    })()
  }

  function stopBgm(): void {
    if (bgmTimer !== null) {
      window.clearInterval(bgmTimer)
      bgmTimer = null
    }
    const player = customPlayers.get('bgm')
    if (player) {
      player.pause()
      player.currentTime = 0
    }
  }

  async function uploadCustom(kind: AudioKind, file: File): Promise<void> {
    const valid = ['audio/mpeg', 'audio/mp3', 'audio/wav', 'audio/x-wav', 'audio/mp4', 'audio/x-m4a']
    if (!valid.includes(file.type) && !/\.(mp3|wav|m4a)$/i.test(file.name)) {
      throw new Error('仅支持 mp3 / wav / m4a 格式')
    }
    if (file.size > 5 * 1024 * 1024) throw new Error('音频文件不能超过 5MB')
    stopBgm()
    customPlayers.get(kind)?.pause()
    const key = makeId('audio')
    await idbPut(ASSETS_DB, key, file)
    localStorage.setItem(CUSTOM_KEYS[kind], key)
  }

  function clearCustom(kind: AudioKind): void {
    const key = localStorage.getItem(CUSTOM_KEYS[kind])
    localStorage.removeItem(CUSTOM_KEYS[kind])
    if (key) void idbGet(ASSETS_DB, key).then(() => undefined).catch(() => undefined)
    customPlayers.get(kind)?.pause()
    customPlayers.delete(kind)
    stopBgm()
  }

  /** 一键清除数据时调用：停止播放、释放 Audio 与 objectURL */
  function dispose(): void {
    stopBgm()
    for (const player of customPlayers.values()) {
      player.pause()
      player.src = ''
    }
    customPlayers.clear()
    for (const url of activeUrls) URL.revokeObjectURL(url)
    activeUrls.clear()
    if (ctx) {
      void ctx.close().catch(() => undefined)
      ctx = null
    }
  }

  return { enabled, setKindEnabled, playTick, playWin, startBgm, stopBgm, uploadCustom, clearCustom, dispose }
}

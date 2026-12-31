<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useSettingsStore } from '@/stores/settings'
import { useTheme } from '@/composables/useTheme'
import { useIntro } from '@/composables/useIntro'

const emit = defineEmits<{ enter: [] }>()

const INTRO_MS = 4600

const settingsStore = useSettingsStore()
const theme = useTheme()
const intro = useIntro()

const ready = ref(false)
const entering = ref(false)
const videoFailed = ref(false)
const videoLoaded = ref(false)
const videoMuted = ref(false)
const videoRef = ref<HTMLVideoElement | null>(null)
let timer = 0

const themeName = computed(() => theme.current.value)
const videoUrl = computed(() => intro.introVideoUrl.value)
const useVideo = computed(() => Boolean(videoUrl.value) && !videoFailed.value)
const activityName = computed(() => settingsStore.settings.activityName || '年度盛典')
const logoUrl = computed(() => theme.logoUrl.value)
const emblemText = computed(() => (themeName.value === 'minimal' ? 'L' : 'LD'))

const particleSeed = (i: number): number => {
  const x = Math.sin(i * 12.9898 + 4.1414) * 43758.5453
  return x - Math.floor(x)
}
const particles = Array.from({ length: 34 }, (_, i) => ({
  left: `${(particleSeed(i + 1) * 100).toFixed(2)}%`,
  top: `${(particleSeed(i + 51) * 100).toFixed(2)}%`,
  delay: `${(particleSeed(i + 101) * 4).toFixed(2)}s`,
  dur: `${(2.8 + particleSeed(i + 151) * 3.6).toFixed(2)}s`,
  size: `${(3 + particleSeed(i + 201) * 8).toFixed(1)}px`,
  drift: `${Math.round(particleSeed(i + 251) * 90 - 45)}px`,
  tilt: `${Math.round(particleSeed(i + 301) * 120 - 60)}deg`,
}))

const sparks = Array.from({ length: 6 }, (_, i) => ({
  angle: i * 60,
  delay: `${(i * 0.35).toFixed(2)}s`,
}))

function startBuiltinTimer(): void {
  window.clearTimeout(timer)
  if (useVideo.value) return
  ready.value = false
  timer = window.setTimeout(() => {
    ready.value = true
  }, INTRO_MS)
}

async function attemptPlay(): Promise<void> {
  const video = videoRef.value
  if (!video) return
  try {
    video.muted = false
    await video.play()
    videoMuted.value = false
  } catch {
    try {
      video.muted = true
      videoMuted.value = true
      await video.play()
    } catch {
      videoFailed.value = true
      startBuiltinTimer()
    }
  }
}

function onVideoEnded(): void {
  ready.value = true
}

function onVideoError(): void {
  videoFailed.value = true
  startBuiltinTimer()
}

function unmute(): void {
  const video = videoRef.value
  if (!video) return
  video.muted = false
  videoMuted.value = false
  void video.play().catch(() => undefined)
}

function skip(): void {
  ready.value = true
}

function enter(): void {
  if (!ready.value || entering.value) return
  entering.value = true
  videoRef.value?.pause()
  intro.markIntroSeen()
  emit('enter')
}

function onKeydown(e: KeyboardEvent): void {
  if (e.code === 'Enter' && ready.value) {
    e.preventDefault()
    enter()
  } else if (e.code === 'Space' && !ready.value) {
    e.preventDefault()
    skip()
  }
}

watch(
  useVideo,
  async (isVideo) => {
    window.clearTimeout(timer)
    if (isVideo) {
      ready.value = false
      await nextTick()
      await attemptPlay()
    } else {
      startBuiltinTimer()
    }
  },
  { immediate: true },
)

watch(videoUrl, async (url) => {
  if (!url) return
  window.clearTimeout(timer)
  await nextTick()
  await attemptPlay()
})

onMounted(() => {
  window.addEventListener('keydown', onKeydown)
  if (!useVideo.value) startBuiltinTimer()
  else void nextTick().then(attemptPlay)
})

onBeforeUnmount(() => {
  window.clearTimeout(timer)
  window.removeEventListener('keydown', onKeydown)
  videoRef.value?.pause()
})
</script>

<template>
  <div class="intro-stage" :class="[`intro-${themeName}`, { 'is-video': useVideo, ready }]" role="dialog" aria-label="开场秀">
    <template v-if="useVideo">
      <video
        ref="videoRef"
        class="intro-video"
        :class="{ dimmed: ready }"
        :src="videoUrl ?? undefined"
        autoplay
        playsinline
        preload="auto"
        @loadeddata="videoLoaded = true"
        @ended="onVideoEnded"
        @error="onVideoError"
      ></video>
      <div class="video-vignette" :class="{ on: ready }"></div>
      <div v-if="!videoLoaded && !videoFailed" class="video-loading">
        <span class="loading-ring"></span>
        开场视频加载中…
      </div>
      <button v-if="videoMuted && !ready" class="sound-toggle" @click="unmute">🔇 点击开启声音</button>
    </template>

    <template v-else>
      <div class="bg-layer"></div>
      <div class="intro-floor"></div>
      <div class="intro-spotlight s1"></div>
      <div class="intro-spotlight s2"></div>
      <div class="intro-curtain left"></div>
      <div class="intro-curtain right"></div>
      <span
        v-for="(p, i) in particles"
        :key="i"
        class="intro-particle"
        :style="{
          left: p.left,
          top: p.top,
          animationDelay: p.delay,
          animationDuration: p.dur,
          width: p.size,
          height: p.size,
          '--drift': p.drift,
          '--tilt': p.tilt,
        }"
      ></span>

      <div class="intro-center">
        <div class="logo-stage">
          <span v-for="s in sparks" :key="s.angle" class="spark" :style="{ transform: `rotate(${s.angle}deg)`, animationDelay: s.delay }"></span>
          <div class="intro-ring r1"></div>
          <div class="intro-ring r2"></div>
          <div class="intro-ring r3"></div>
          <div class="logo-halo">
            <img v-if="logoUrl" :src="logoUrl" class="intro-logo-img" alt="活动 Logo" />
            <div v-else class="intro-emblem" aria-hidden="true">
              <span class="emblem-core">{{ emblemText }}</span>
              <span class="emblem-shine"></span>
            </div>
          </div>
        </div>

        <p class="intro-kicker">LUCKY DRAW · ANNUAL GALA</p>
        <h1 class="intro-title">{{ activityName }}</h1>
        <div class="intro-divider"><i></i><b>✦</b><i></i></div>
        <p class="intro-sub">万象更新 · 好运即将揭晓</p>
      </div>
    </template>

    <button v-if="!ready" class="skip-btn" @click="skip">跳过开场 ›</button>

    <Transition name="enter-btn">
      <button v-if="ready" class="enter-btn" @click="enter">
        <span class="enter-glow"></span>
        <span class="enter-main">开启年度盛典</span>
        <small>ENTER THE CEREMONY</small>
      </button>
    </Transition>
  </div>
</template>

<style scoped>
.intro-stage {
  position: fixed;
  inset: 0;
  z-index: 600;
  display: grid;
  place-items: center;
  overflow: hidden;
  background: #040a1c;
  color: #f8fafc;
  user-select: none;
}
.intro-video {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
  transition: transform 5s ease-out, filter 600ms ease;
  transform: scale(1.02);
}
.intro-stage.ready .intro-video.dimmed {
  transform: scale(1.06);
  filter: brightness(0.58) saturate(1.05);
}
.video-vignette {
  position: absolute;
  inset: 0;
  pointer-events: none;
  background: radial-gradient(ellipse at 50% 55%, transparent 30%, rgb(2 6 18 / 55%) 100%);
  opacity: 0.55;
  transition: opacity 500ms ease;
}
.video-vignette.on {
  opacity: 1;
  background: radial-gradient(ellipse at 50% 60%, rgb(2 6 18 / 25%) 0%, rgb(2 6 18 / 72%) 100%);
}
.video-loading {
  position: relative;
  z-index: 2;
  display: inline-flex;
  align-items: center;
  gap: 12px;
  font-size: 0.95rem;
  letter-spacing: 0.16em;
  color: rgb(255 255 255 / 78%);
}
.loading-ring {
  width: 18px;
  height: 18px;
  border-radius: 50%;
  border: 2px solid rgb(255 255 255 / 25%);
  border-top-color: #fff;
  animation: spin 0.9s linear infinite;
}
.sound-toggle {
  position: absolute;
  left: 50%;
  bottom: 34px;
  transform: translateX(-50%);
  z-index: 4;
  padding: 9px 20px;
  border-radius: 999px;
  border: 1px solid rgb(255 255 255 / 28%);
  background: rgb(10 15 30 / 62%);
  color: #fff;
  font-size: 0.82rem;
  letter-spacing: 0.08em;
  backdrop-filter: blur(12px);
}

.bg-layer,
.intro-floor,
.intro-spotlight,
.intro-curtain {
  position: absolute;
  pointer-events: none;
}
.intro-center {
  position: relative;
  z-index: 3;
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  padding: 0 28px;
  max-width: min(1100px, 94vw);
}

.logo-stage {
  position: relative;
  width: clamp(180px, 26vh, 280px);
  aspect-ratio: 1;
  display: grid;
  place-items: center;
  margin-bottom: clamp(18px, 3vh, 34px);
}
.intro-ring {
  position: absolute;
  border-radius: 50%;
  pointer-events: none;
}
.r1 {
  inset: -12%;
  border: 1px solid currentColor;
  opacity: 0.35;
  border-style: dashed;
  animation: spin 26s linear infinite, ring-in 1.4s cubic-bezier(0.16, 1, 0.3, 1) both;
}
.r2 {
  inset: 2%;
  border: 1.5px solid currentColor;
  opacity: 0.55;
  border-left-color: transparent;
  border-bottom-color: transparent;
  animation: spin 9s linear infinite reverse, ring-in 1.2s 0.15s cubic-bezier(0.16, 1, 0.3, 1) both;
}
.r3 {
  inset: 14%;
  border: 1px solid currentColor;
  opacity: 0.28;
  animation: ring-pulse 2.8s ease-in-out infinite;
}
.logo-halo {
  position: relative;
  width: 58%;
  height: 58%;
  border-radius: 30%;
  display: grid;
  place-items: center;
  background: rgb(255 255 255 / 6%);
  border: 1px solid currentColor;
  box-shadow: 0 0 60px currentColor, inset 0 0 32px rgb(255 255 255 / 10%);
  backdrop-filter: blur(10px);
  overflow: hidden;
  animation: logo-in 1.3s cubic-bezier(0.16, 1, 0.3, 1) both;
}
.intro-logo-img {
  width: 100%;
  height: 100%;
  object-fit: contain;
  padding: 10px;
}
.intro-emblem {
  position: relative;
  width: 100%;
  height: 100%;
  display: grid;
  place-items: center;
}
.emblem-core {
  font-family: var(--font-display);
  font-weight: 900;
  font-size: clamp(2.6rem, 6.4vh, 4.4rem);
  letter-spacing: 0.04em;
  line-height: 1;
  color: currentColor;
  text-shadow: 0 0 28px currentColor;
}
.emblem-shine {
  position: absolute;
  inset: 0;
  background: linear-gradient(110deg, transparent 25%, rgb(255 255 255 / 55%) 50%, transparent 75%);
  transform: translateX(-120%);
  animation: emblem-sheen 2.8s 1s ease-in-out infinite;
}
.spark {
  position: absolute;
  left: 50%;
  top: 50%;
  width: 2px;
  height: 44%;
  margin-left: -1px;
  transform-origin: 0 0;
  background: linear-gradient(180deg, transparent 10%, currentColor 90%);
  opacity: 0.4;
  animation: spark-pulse 2.4s ease-in-out infinite;
}

.intro-kicker {
  font-family: var(--font-number);
  font-size: clamp(0.72rem, 1.3vw, 0.95rem);
  letter-spacing: 0.46em;
  text-indent: 0.46em;
  opacity: 0.72;
  margin-bottom: 14px;
  animation: rise-in 1s 0.35s cubic-bezier(0.16, 1, 0.3, 1) both;
}
.intro-title {
  margin: 0;
  font-size: clamp(2.4rem, 6.6vw, 5.4rem);
  font-weight: 900;
  letter-spacing: 0.14em;
  text-indent: 0.14em;
  line-height: 1.15;
  max-width: 100%;
  overflow-wrap: anywhere;
  animation: title-in 1.25s 0.5s cubic-bezier(0.16, 1, 0.3, 1) both;
}
.intro-divider {
  display: flex;
  align-items: center;
  gap: 14px;
  margin: 18px 0 12px;
  font-size: 0.85rem;
  opacity: 0.85;
  animation: rise-in 1s 0.8s cubic-bezier(0.16, 1, 0.3, 1) both;
}
.intro-divider i {
  display: block;
  width: clamp(48px, 10vw, 130px);
  height: 1px;
  background: linear-gradient(90deg, transparent, currentColor);
}
.intro-divider i:last-child {
  background: linear-gradient(90deg, currentColor, transparent);
}
.intro-sub {
  font-size: clamp(0.9rem, 1.6vw, 1.1rem);
  letter-spacing: 0.34em;
  text-indent: 0.34em;
  opacity: 0.8;
  animation: rise-in 1s 0.95s cubic-bezier(0.16, 1, 0.3, 1) both;
}
.intro-particle {
  position: absolute;
  z-index: 2;
  border-radius: 50%;
  background: currentColor;
  opacity: 0;
  animation-name: float-dot;
  animation-timing-function: ease-in-out;
  animation-iteration-count: infinite;
}

.skip-btn {
  position: absolute;
  right: clamp(18px, 3vw, 40px);
  bottom: clamp(18px, 3vh, 34px);
  z-index: 8;
  padding: 8px 18px;
  border-radius: 999px;
  border: 1px solid rgb(255 255 255 / 24%);
  background: rgb(8 12 24 / 46%);
  color: rgb(255 255 255 / 72%);
  font-size: 0.82rem;
  letter-spacing: 0.12em;
  backdrop-filter: blur(10px);
  transition: color 160ms ease, border-color 160ms ease, background 160ms ease;
}
.skip-btn:hover {
  color: #fff;
  border-color: rgb(255 255 255 / 55%);
  background: rgb(8 12 24 / 68%);
}
.enter-btn {
  position: absolute;
  left: 50%;
  bottom: clamp(44px, 10vh, 110px);
  transform: translateX(-50%);
  z-index: 9;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
  min-width: min(360px, 82vw);
  padding: 18px 46px 16px;
  border-radius: 999px;
  border: 1.5px solid rgb(255 255 255 / 55%);
  overflow: hidden;
  color: #fff;
  box-shadow: 0 0 0 6px rgb(255 255 255 / 8%), 0 18px 50px rgb(0 0 0 / 40%), var(--glow);
  transition: transform 180ms ease, box-shadow 180ms ease;
}
.enter-btn:hover {
  transform: translateX(-50%) translateY(-3px) scale(1.03);
}
.enter-btn:active {
  transform: translateX(-50%) scale(0.99);
}
.enter-glow {
  position: absolute;
  inset: 0;
  background: linear-gradient(110deg, transparent 20%, rgb(255 255 255 / 38%) 50%, transparent 80%);
  transform: translateX(-120%);
  animation: enter-sheen 2.8s 0.6s ease-in-out infinite;
  pointer-events: none;
}
.enter-main {
  position: relative;
  font-size: clamp(1.25rem, 2.2vw, 1.65rem);
  font-weight: 900;
  letter-spacing: 0.24em;
  text-indent: 0.24em;
  white-space: nowrap;
}
.enter-btn small {
  position: relative;
  font-family: var(--font-number);
  font-size: 0.64rem;
  letter-spacing: 0.34em;
  opacity: 0.82;
}
.enter-btn-enter-active {
  transition: opacity 420ms ease, transform 560ms cubic-bezier(0.16, 1, 0.3, 1);
}
.enter-btn-enter-from {
  opacity: 0;
  transform: translateX(-50%) translateY(24px) scale(0.9);
}

/* ================= 🌌 星际深空 ================= */
.intro-tech {
  background: radial-gradient(ellipse at 50% 24%, #0b2c6a 0%, #071438 46%, #020614 100%);
  color: #7dd3fc;
}
.intro-tech .bg-layer {
  inset: 0;
  background:
    linear-gradient(rgb(56 189 248 / 7%) 1px, transparent 1px),
    linear-gradient(90deg, rgb(56 189 248 / 7%) 1px, transparent 1px),
    radial-gradient(circle at 50% 50%, rgb(56 189 248 / 16%), transparent 58%);
  background-size: 56px 56px, 56px 56px, 100% 100%;
  mask-image: radial-gradient(ellipse at 50% 45%, #000 20%, transparent 78%);
  animation: grid-drift 22s linear infinite;
}
.intro-tech .intro-floor {
  left: -20%;
  right: -20%;
  bottom: -24%;
  height: 52%;
  background:
    linear-gradient(180deg, transparent, rgb(56 189 248 / 16%) 40%, transparent 92%),
    repeating-linear-gradient(90deg, rgb(56 189 248 / 12%) 0 1px, transparent 1px 64px);
  transform: perspective(520px) rotateX(72deg);
  transform-origin: bottom center;
  opacity: 0.75;
}
.intro-tech::after {
  content: '';
  position: absolute;
  left: 50%;
  top: 50%;
  width: 150vmax;
  height: 150vmax;
  transform: translate(-50%, -50%);
  background: conic-gradient(from 0deg, transparent 0 14%, rgb(56 189 248 / 8%) 14.5% 15%, transparent 15.5% 32%, rgb(129 140 248 / 8%) 32.5% 33%, transparent 33.5% 100%);
  animation: spin 34s linear infinite;
  pointer-events: none;
}
.intro-tech .intro-title {
  font-style: italic;
  background: linear-gradient(180deg, #ffffff 8%, #bae6fd 52%, #7dd3fc 100%);
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
  filter: drop-shadow(0 0 24px rgb(56 189 248 / 45%));
}
.intro-tech .logo-halo { color: #7dd3fc; }
.intro-tech .intro-particle { color: #bae6fd; box-shadow: 0 0 10px #7dd3fc; }
.intro-tech .enter-btn {
  background: linear-gradient(135deg, #2563eb, #0ea5e9);
  border-color: rgb(186 230 253 / 75%);
}

/* ================= 🏮 盛典金红 ================= */
.intro-festive {
  background: radial-gradient(ellipse at 50% 26%, #8f1d1d 0%, #4c0b10 48%, #1f0508 100%);
  color: #fde68a;
}
.intro-festive .bg-layer {
  inset: 0;
  background:
    radial-gradient(circle at 50% 44%, rgb(251 191 36 / 20%), transparent 60%),
    repeating-radial-gradient(circle at 50% 44%, rgb(253 224 71 / 5%) 0 2px, transparent 2px 46px);
}
.intro-festive .intro-spotlight {
  top: -12%;
  width: 46vw;
  height: 130vh;
  filter: blur(8px);
  opacity: 0.62;
  background: linear-gradient(180deg, rgb(254 240 138 / 48%), transparent 82%);
  clip-path: polygon(44% 0, 56% 0, 100% 100%, 0 100%);
  animation: spotlight-sway 5s ease-in-out infinite alternate;
}
.intro-festive .intro-spotlight.s1 { left: -6%; transform-origin: 50% 0; animation-delay: -1.4s; }
.intro-festive .intro-spotlight.s2 { right: -6%; transform-origin: 50% 0; animation-delay: -3s; }
.intro-festive .intro-curtain {
  top: 0;
  bottom: 0;
  width: 16vw;
  background:
    linear-gradient(90deg, #4c0b10, #b91c1c 30%, #7f1d1d 60%, #b91c1c 82%, #4c0b10);
  box-shadow: 0 0 60px rgb(0 0 0 / 55%);
  animation: curtain-open 2.4s cubic-bezier(0.16, 1, 0.3, 1) both;
}
.intro-festive .intro-curtain.left { left: 0; border-right: 2px solid rgb(251 191 36 / 55%); }
.intro-festive .intro-curtain.right { right: 0; border-left: 2px solid rgb(251 191 36 / 55%); }
.intro-festive .intro-curtain::after {
  content: '';
  position: absolute;
  inset: 0;
  background: repeating-linear-gradient(90deg, rgb(0 0 0 / 16%) 0 14px, transparent 14px 46px);
}
.intro-festive .intro-floor {
  left: 0;
  right: 0;
  bottom: 0;
  height: 30%;
  background: linear-gradient(180deg, transparent, rgb(127 29 29 / 65%) 70%, #2a0609);
}
.intro-festive .intro-title {
  font-family: 'STKaiti', 'KaiTi', 'Songti SC', var(--font-display);
  letter-spacing: 0.18em;
  background: linear-gradient(180deg, #fff7d6 0%, #fde68a 38%, #f59e0b 78%, #fbbf24 100%);
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
  filter: drop-shadow(0 4px 18px rgb(185 28 28 / 85%));
}
.intro-festive .logo-halo {
  border-radius: 50%;
  background: radial-gradient(circle at 35% 28%, rgb(255 247 214 / 22%), rgb(153 27 27 / 45%));
  color: #fde68a;
  box-shadow: 0 0 66px rgb(251 191 36 / 55%), inset 0 0 30px rgb(253 224 71 / 24%);
}
.intro-festive .intro-particle {
  border-radius: 2px;
  color: #fde68a;
  box-shadow: 0 0 8px rgb(251 191 36 / 80%);
  transform: rotate(45deg);
}
.intro-festive .intro-divider b { color: #fbbf24; }
.intro-festive .enter-btn {
  background: linear-gradient(135deg, #b91c1c, #ea580c 55%, #b91c1c);
  border-color: rgb(253 224 71 / 80%);
  box-shadow: 0 0 0 6px rgb(251 191 36 / 12%), 0 18px 50px rgb(0 0 0 / 45%), 0 0 40px rgb(251 191 36 / 45%);
}

/* ================= ◻️ 极简白昼 ================= */
.intro-minimal {
  background: linear-gradient(165deg, #ffffff 0%, #f4f7fb 52%, #eef2f9 100%);
  color: #1d4ed8;
}
.intro-minimal .bg-layer {
  inset: 0;
  background:
    radial-gradient(circle at 22% 24%, rgb(191 219 254 / 75%), transparent 42%),
    radial-gradient(circle at 78% 70%, rgb(254 215 170 / 62%), transparent 46%),
    radial-gradient(circle at 62% 16%, rgb(224 231 255 / 70%), transparent 38%);
  animation: blob-breathe 8s ease-in-out infinite alternate;
}
.intro-minimal .intro-floor {
  left: 50%;
  bottom: 8%;
  width: min(760px, 80vw);
  height: 1px;
  transform: translateX(-50%);
  background: linear-gradient(90deg, transparent, rgb(30 64 175 / 26%), transparent);
}
.intro-minimal .logo-halo {
  border-radius: 26px;
  background: #ffffff;
  color: #1e3a8a;
  border-color: rgb(37 99 235 / 22%);
  box-shadow: 0 24px 60px rgb(37 99 235 / 18%), 0 0 0 10px rgb(255 255 255 / 55%);
}
.intro-minimal .emblem-core {
  font-family: Georgia, 'Times New Roman', serif;
  font-size: clamp(3rem, 7vh, 4.8rem);
}
.intro-minimal .r1 { border-color: rgb(37 99 235 / 24%); }
.intro-minimal .r2 { border-color: rgb(249 115 22 / 42%); border-left-color: transparent; border-bottom-color: transparent; }
.intro-minimal .r3 { border-color: rgb(37 99 235 / 16%); }
.intro-minimal .spark { color: #f97316; opacity: 0.32; }
.intro-minimal .intro-title {
  color: #0f172a;
  text-shadow: 0 10px 34px rgb(37 99 235 / 12%);
}
.intro-minimal .intro-kicker { color: #64748b; }
.intro-minimal .intro-sub { color: #475569; }
.intro-minimal .intro-divider { color: #2563eb; }
.intro-minimal .intro-particle {
  border-radius: 3px;
  color: #93c5fd;
  box-shadow: 0 0 0 1px rgb(37 99 235 / 10%);
}
.intro-minimal .intro-particle:nth-child(3n) { color: #fdba74; }
.intro-minimal .enter-btn {
  background: linear-gradient(135deg, #1e293b, #1d4ed8);
  border-color: rgb(255 255 255 / 70%);
  box-shadow: 0 0 0 6px rgb(37 99 235 / 8%), 0 18px 44px rgb(37 99 235 / 26%);
}
.intro-minimal .skip-btn {
  border-color: rgb(15 23 42 / 16%);
  background: rgb(255 255 255 / 65%);
  color: #475569;
}
.intro-minimal .skip-btn:hover {
  color: #0f172a;
  border-color: rgb(15 23 42 / 35%);
  background: rgb(255 255 255 / 90%);
}

@keyframes spin { to { transform: rotate(360deg); } }
@keyframes ring-in {
  from { opacity: 0; transform: scale(0.55) rotate(-40deg); }
  to { opacity: 0.55; transform: scale(1) rotate(0deg); }
}
@keyframes ring-pulse {
  0%, 100% { transform: scale(0.94); opacity: 0.22; }
  50% { transform: scale(1.08); opacity: 0.45; }
}
@keyframes logo-in {
  0% { opacity: 0; transform: scale(0.55) rotate(-8deg); filter: blur(8px); }
  62% { opacity: 1; transform: scale(1.08) rotate(2deg); filter: blur(0); }
  100% { opacity: 1; transform: scale(1) rotate(0deg); }
}
@keyframes emblem-sheen {
  0%, 55% { transform: translateX(-130%); }
  100% { transform: translateX(130%); }
}
@keyframes spark-pulse {
  0%, 100% { opacity: 0.18; }
  50% { opacity: 0.62; }
}
@keyframes rise-in {
  from { opacity: 0; transform: translateY(22px); }
  to { opacity: 1; transform: translateY(0); }
}
@keyframes title-in {
  0% { opacity: 0; transform: translateY(26px) scale(0.94); letter-spacing: 0.4em; filter: blur(10px); }
  100% { opacity: 1; transform: translateY(0) scale(1); letter-spacing: 0.14em; filter: blur(0); }
}
@keyframes float-dot {
  0% { opacity: 0; transform: translate3d(0, 18px, 0) rotate(0deg); }
  25% { opacity: 0.8; }
  100% { opacity: 0; transform: translate3d(var(--drift), -120px, 0) rotate(var(--tilt)); }
}
@keyframes grid-drift {
  from { background-position: 0 0, 0 0, 0 0; }
  to { background-position: 56px 56px, 56px 56px, 0 0; }
}
@keyframes spotlight-sway {
  from { transform: rotate(-9deg); }
  to { transform: rotate(9deg); }
}
@keyframes curtain-open {
  from { transform: translateX(0); }
  to { transform: translateX(0) scaleX(0.84); }
}
.intro-festive .intro-curtain.left { animation-name: curtain-left; }
.intro-festive .intro-curtain.right { animation-name: curtain-right; }
@keyframes curtain-left {
  from { transform: translateX(0); }
  to { transform: translateX(-46%); }
}
@keyframes curtain-right {
  from { transform: translateX(0); }
  to { transform: translateX(46%); }
}
@keyframes blob-breathe {
  from { transform: scale(1) rotate(0deg); }
  to { transform: scale(1.06) rotate(2deg); }
}
@keyframes enter-sheen {
  0%, 58% { transform: translateX(-130%); }
  100% { transform: translateX(130%); }
}
@media (max-width: 720px) {
  .intro-festive .intro-curtain { width: 22vw; }
  .enter-btn { padding: 14px 28px 12px; }
}
</style>

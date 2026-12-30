<script setup lang="ts">
import { computed } from 'vue'
import giftTech from '@/assets/stage/gift-tech.webp'
import giftFestive from '@/assets/stage/gift-festive.webp'
import { useTheme } from '@/composables/useTheme'

defineProps<{
  activityName: string
  participantCount: number
  prizeCount: number
  precheck: string | null
}>()

const emit = defineEmits<{ start: [] }>()
const theme = useTheme()
const giftSrc = computed(() => (theme.current.value === 'festive' ? giftFestive : giftTech))
</script>

<template>
  <div class="idle-hero" :class="`theme-${theme.current.value}`">
    <div class="hero-title-block">
      <p class="event-tag">— {{ activityName || '年会盛典' }} · 好运连连 —</p>
      <div class="title-row">
        <span class="title-beam left" aria-hidden="true"></span>
        <h1 class="hero-title">幸运抽奖</h1>
        <span class="title-beam right" aria-hidden="true"></span>
      </div>
      <p class="hero-subtitle">LUCKY DRAW</p>
    </div>

    <div class="gift-scene" aria-hidden="true">
      <div class="scene-halo"></div>
      <div class="orbit-ring ring-a"><i class="satellite"></i></div>
      <div class="orbit-ring ring-b"></div>
      <img class="gift-img" :src="giftSrc" alt="" />
      <div class="gift-platform"></div>
    </div>

    <div class="hero-actions">
      <button class="start-pill" :disabled="!!precheck" @click="emit('start')">
        <span class="pill-sheen"></span>
        开始抽奖
      </button>
      <p v-if="precheck" class="precheck-tip">{{ precheck }}</p>
      <template v-else>
        <p class="meta-line">{{ participantCount }} 位参与者 · {{ prizeCount }} 个奖项按排名依次抽取</p>
        <p class="hint-line">按 Space 开始 · 每个奖项抽完暂停，主持人按「继续抽奖」控场</p>
      </template>
    </div>
  </div>
</template>

<style scoped>
.idle-hero {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  text-align: center;
  padding: 4px 0 20px;
}
.event-tag {
  font-size: 0.92rem;
  letter-spacing: 0.28em;
  color: color-mix(in oklch, var(--color-accent), white 25%);
  margin-bottom: 8px;
}
.title-row { display: flex; align-items: center; justify-content: center; gap: 26px; }
.hero-title {
  font-size: clamp(3rem, 6.6vw, 5.8rem);
  font-weight: 900;
  font-style: italic;
  letter-spacing: 0.1em;
  line-height: 1.1;
  padding-right: 0.1em;
  background: linear-gradient(180deg, #ffffff 15%, #e0f2fe 55%, #60a5fa 100%);
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
  filter: drop-shadow(0 0 28px color-mix(in oklch, var(--color-accent), transparent 60%));
}
.theme-festive .hero-title {
  background: linear-gradient(180deg, #fffbeb 10%, #fde68a 55%, #f59e0b 100%);
  -webkit-background-clip: text;
  background-clip: text;
  font-style: normal;
}
.theme-minimal .hero-title {
  background: linear-gradient(180deg, #0f172a, #1d4ed8);
  -webkit-background-clip: text;
  background-clip: text;
  filter: none;
}
.title-beam {
  width: clamp(70px, 10vw, 170px);
  height: 4px;
  border-radius: 999px;
  background: linear-gradient(90deg, transparent, var(--color-accent));
  box-shadow: 0 0 18px var(--color-accent);
}
.title-beam.right { transform: scaleX(-1); }
.hero-subtitle {
  margin-top: 10px;
  font-family: var(--font-number);
  font-size: clamp(0.95rem, 1.4vw, 1.3rem);
  letter-spacing: 0.85em;
  padding-left: 0.85em;
  color: color-mix(in oklch, var(--color-text), transparent 18%);
}

.gift-scene {
  position: relative;
  width: min(52vh, 450px);
  height: min(42vh, 360px);
  display: grid;
  place-items: center;
  margin: 2px 0;
}
.gift-img {
  position: relative;
  z-index: 2;
  width: 88%;
  height: 88%;
  object-fit: contain;
  animation: gift-float 4.2s ease-in-out infinite;
  filter: drop-shadow(0 18px 36px color-mix(in oklch, var(--color-accent), transparent 65%));
}
.theme-minimal .gift-img { width: 76%; height: 76%; }
.scene-halo {
  position: absolute;
  width: 100%;
  height: 80%;
  border-radius: 50%;
  background: radial-gradient(circle, color-mix(in oklch, var(--color-accent), transparent 68%), transparent 68%);
}
.orbit-ring {
  position: absolute;
  left: 50%;
  top: 52%;
  border-radius: 50%;
  border: 1.5px solid color-mix(in oklch, var(--color-accent), transparent 35%);
  box-shadow: 0 0 18px color-mix(in oklch, var(--color-accent), transparent 60%);
  pointer-events: none;
}
.ring-a {
  width: 136%;
  height: 44%;
  transform: translate(-50%, -50%) rotate(-14deg);
  animation: orbit-breathe 5s ease-in-out infinite;
}
.satellite {
  position: absolute;
  inset: -1.5px;
  border-radius: 50%;
  border: 2px solid transparent;
  border-top-color: #ffffff;
  border-right-color: var(--color-accent);
  filter: drop-shadow(0 0 10px var(--color-accent));
  animation: spin-360 6s linear infinite;
}
.ring-b {
  width: 118%;
  height: 36%;
  transform: translate(-50%, -50%) rotate(10deg);
  opacity: 0.55;
  border-style: dashed;
  animation: orbit-breathe-alt 7s ease-in-out infinite;
}
.gift-platform {
  position: absolute;
  bottom: 2%;
  width: 78%;
  height: 14%;
  border-radius: 50%;
  background: radial-gradient(ellipse at center, color-mix(in oklch, var(--color-accent), transparent 35%), transparent 72%);
  border-top: 2px solid color-mix(in oklch, var(--color-accent), transparent 40%);
  filter: blur(0.4px);
}

.hero-actions { display: flex; flex-direction: column; align-items: center; gap: 10px; margin-top: 10px; }
.start-pill {
  position: relative;
  overflow: hidden;
  min-width: 320px;
  padding: 18px 64px;
  border-radius: 999px;
  border: 1.5px solid color-mix(in oklch, var(--color-accent), white 20%);
  background: linear-gradient(135deg, #2563eb, #0ea5e9);
  color: #fff;
  font-size: 1.45rem;
  font-weight: 800;
  letter-spacing: 0.3em;
  text-indent: 0.3em;
  box-shadow:
    0 0 0 6px color-mix(in oklch, var(--color-accent), transparent 90%),
    0 0 38px color-mix(in oklch, var(--color-accent), transparent 45%);
  transition: transform var(--anim-duration-fast), box-shadow var(--anim-duration-fast), opacity var(--anim-duration-fast);
}
.start-pill:hover:not(:disabled) {
  transform: translateY(-2px) scale(1.03);
  box-shadow:
    0 0 0 9px color-mix(in oklch, var(--color-accent), transparent 86%),
    0 0 54px color-mix(in oklch, var(--color-accent), transparent 30%);
}
.start-pill:disabled { opacity: 0.45; cursor: not-allowed; }
.theme-festive .start-pill { background: linear-gradient(135deg, #dc2626, #b91c1c 55%, #ea580c); }
.theme-minimal .start-pill { background: linear-gradient(135deg, #1e293b, #1d4ed8); box-shadow: 0 14px 32px rgb(37 99 235 / 22%); }
.pill-sheen {
  position: absolute;
  inset: -60% -20%;
  background: linear-gradient(100deg, transparent 35%, rgb(255 255 255 / 24%) 50%, transparent 65%);
  transform: translateX(-70%);
  animation: sheen-move 3.4s ease-in-out infinite;
}
.meta-line { font-size: 0.95rem; color: var(--color-text-muted); letter-spacing: 0.06em; }
.hint-line { font-size: 0.78rem; color: var(--color-text-muted); opacity: 0.85; }
.precheck-tip {
  max-width: 620px;
  padding: 10px 18px;
  border-radius: 12px;
  border: 1px solid color-mix(in oklch, var(--color-danger), transparent 40%);
  background: color-mix(in oklch, var(--color-danger), transparent 88%);
  color: var(--color-danger);
  font-size: 0.86rem;
}
@keyframes gift-float {
  0%, 100% { transform: translateY(0) rotate(-1.5deg); }
  50% { transform: translateY(-14px) rotate(1.5deg); }
}
@keyframes orbit-breathe {
  0%, 100% { transform: translate(-50%, -50%) rotate(-14deg) scale(1); }
  50% { transform: translate(-50%, -50%) rotate(-14deg) scale(1.045); }
}
@keyframes orbit-breathe-alt {
  0%, 100% { transform: translate(-50%, -50%) rotate(10deg) scale(1); }
  50% { transform: translate(-50%, -50%) rotate(10deg) scale(0.96); }
}
@keyframes spin-360 { to { transform: rotate(360deg); } }
@keyframes sheen-move { 0%, 40% { transform: translateX(-70%); } 100% { transform: translateX(70%); } }
</style>

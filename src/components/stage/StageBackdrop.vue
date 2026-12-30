<script setup lang="ts">
import { computed } from 'vue'
import { useTheme } from '@/composables/useTheme'

defineProps<{ energetic?: boolean }>()
const theme = useTheme()
const mode = computed(() => theme.current.value)

const techStars = Array.from({ length: 26 }, (_, i) => ({
  id: i,
  left: `${(i * 37 + 11) % 98}%`,
  top: `${(i * 53 + 7) % 92}%`,
  size: i % 4 === 0 ? 3 : 2,
  delay: `${(i % 9) * 0.35}s`,
}))
const festiveSparks = Array.from({ length: 20 }, (_, i) => ({
  id: i,
  left: `${(i * 47 + 5) % 96}%`,
  delay: `${(i % 10) * 0.6}s`,
  duration: `${6 + (i % 5)}s`,
  size: 4 + (i % 4) * 2,
}))
</script>

<template>
  <div class="backdrop" :class="[`theme-${mode}`, { energetic }]" aria-hidden="true">
    <!-- 🌌 星际深空 -->
    <template v-if="mode === 'tech'">
      <div class="tech-grid"></div>
      <div class="tech-floor"></div>
      <span v-for="s in techStars" :key="s.id" class="tech-star"
        :style="{ left: s.left, top: s.top, width: `${s.size}px`, height: `${s.size}px`, animationDelay: s.delay }" />
      <div class="tech-ring ring-a"></div>
      <div class="tech-ring ring-b"></div>
      <div class="tech-ring ring-c"></div>
      <div class="tech-scan"></div>
      <div class="tech-horizon"></div>
      <div class="tech-arc arc-outer"></div>
      <div class="tech-arc arc-inner"></div>
      <div class="tech-floor-glow"></div>
    </template>

    <!-- 🏮 盛典金红 -->
    <template v-else-if="mode === 'festive'">
      <div class="festive-curtain"></div>
      <div class="festive-beam beam-left"></div>
      <div class="festive-beam beam-right"></div>
      <div class="festive-arch"></div>
      <span v-for="s in festiveSparks" :key="s.id" class="festive-spark"
        :style="{ left: s.left, width: `${s.size}px`, height: `${s.size * 2}px`, animationDelay: s.delay, animationDuration: s.duration }" />
      <div class="festive-corner tl"></div>
      <div class="festive-corner tr"></div>
      <div class="festive-corner bl"></div>
      <div class="festive-corner br"></div>
    </template>

    <!-- ◻️ 极简白昼 -->
    <template v-else>
      <div class="minimal-blob blob-a"></div>
      <div class="minimal-blob blob-b"></div>
      <div class="minimal-ring mr-a"></div>
      <div class="minimal-ring mr-b"></div>
      <div class="minimal-lines"></div>
    </template>
  </div>
</template>

<style scoped>
.backdrop { position: fixed; inset: 0; overflow: hidden; pointer-events: none; z-index: 0; }

/* ===== 星际深空 ===== */
.theme-tech { background: radial-gradient(ellipse at 50% 12%, oklch(24% 0.09 258), oklch(13% 0.05 265) 58%, oklch(9% 0.03 268) 100%); }
.tech-arc {
  position: absolute;
  left: -22%;
  width: 144%;
  height: 42vh;
  border-radius: 50% 50% 0 0;
  border-top: 3px solid color-mix(in oklch, var(--color-accent), white 20%);
  box-shadow: 0 -6px 32px color-mix(in oklch, var(--color-accent), transparent 30%), inset 0 18px 44px color-mix(in oklch, var(--color-primary), transparent 60%);
  pointer-events: none;
}
.arc-outer { bottom: -33vh; opacity: 0.95; }
.arc-inner { bottom: -39vh; height: 48vh; opacity: 0.5; border-top-width: 2px; border-top-color: #60a5fa; }
.tech-floor-glow {
  position: absolute;
  left: 0; right: 0; bottom: 0;
  height: 22vh;
  background: radial-gradient(ellipse at 50% 100%, rgb(37 99 235 / 28%), transparent 72%);
}
.tech-grid { position: absolute; inset: 0; background-image: var(--stage-pattern); background-size: var(--stage-pattern-size); opacity: 0.9; }
.tech-floor {
  position: absolute; left: -30%; right: -30%; bottom: -22%; height: 55%;
  background-image: linear-gradient(rgb(34 211 238 / 16%) 1px, transparent 1px), linear-gradient(90deg, rgb(34 211 238 / 12%) 1px, transparent 1px);
  background-size: 60px 44px;
  transform: perspective(420px) rotateX(68deg);
  animation: floor-move 4s linear infinite;
  mask-image: linear-gradient(transparent, black 55%);
}
.tech-star { position: absolute; border-radius: 50%; background: #e0f2fe; box-shadow: 0 0 8px #38bdf8; animation: twinkle 3s ease-in-out infinite; }
.tech-ring { position: absolute; left: 50%; top: 50%; border-radius: 50%; border: 1px solid rgb(56 189 248 / 18%); transform: translate(-50%, -50%); }
.ring-a { width: 58vmin; height: 58vmin; border-style: dashed; animation: spin 60s linear infinite; }
.ring-b { width: 82vmin; height: 82vmin; border-color: rgb(167 139 250 / 16%); animation: spin-rev 95s linear infinite; }
.ring-c { width: 112vmin; height: 112vmin; border-color: rgb(34 211 238 / 9%); animation: spin 140s linear infinite; }
.energetic .tech-ring { border-color: rgb(34 211 238 / 34%); }
.tech-scan {
  position: absolute; top: 0; bottom: 0; width: 28vw;
  background: linear-gradient(90deg, transparent, rgb(56 189 248 / 7%), transparent);
  animation: scan 9s linear infinite;
}
.tech-horizon {
  position: absolute; left: 0; right: 0; top: 50%; height: 1px;
  background: linear-gradient(90deg, transparent, rgb(34 211 238 / 35%), transparent);
}
@keyframes floor-move { to { background-position: 0 44px; } }
@keyframes twinkle { 0%, 100% { opacity: 0.25; } 50% { opacity: 1; } }
@keyframes spin { to { transform: translate(-50%, -50%) rotate(360deg); } }
@keyframes spin-rev { to { transform: translate(-50%, -50%) rotate(-360deg); } }
@keyframes scan { from { transform: translateX(-30vw); } to { transform: translateX(130vw); } }

/* ===== 盛典金红 ===== */
.theme-festive { background: radial-gradient(ellipse at 50% 0%, oklch(32% 0.12 32), oklch(14% 0.06 25) 75%); }
.festive-curtain { position: absolute; inset: 0; background-image: var(--stage-pattern); opacity: 0.95; }
.festive-beam {
  position: absolute; top: -10%; width: 42vw; height: 115%;
  background: linear-gradient(180deg, rgb(253 230 138 / 18%), transparent 70%);
  clip-path: polygon(42% 0, 58% 0, 100% 100%, 0 100%);
  transform-origin: top center;
  animation: beam-sway 7s ease-in-out infinite alternate;
}
.beam-left { left: 2%; transform: rotate(-12deg); }
.beam-right { right: 2%; transform: rotate(12deg); animation-delay: -3s; }
.festive-arch {
  position: absolute; left: 3%; right: 3%; top: 3%; bottom: 3%;
  border: 1px solid rgb(251 191 36 / 30%);
  border-radius: 26px;
  box-shadow: inset 0 0 90px rgb(251 191 36 / 6%);
}
.festive-spark {
  position: absolute; top: -30px; border-radius: 2px;
  background: linear-gradient(180deg, #fde68a, #f59e0b);
  box-shadow: 0 0 10px rgb(251 191 36 / 60%);
  opacity: 0;
  animation: spark-fall linear infinite;
}
.festive-corner { position: absolute; width: 64px; height: 64px; border: 3px solid rgb(251 191 36 / 65%); }
.festive-corner.tl { left: 22px; top: 22px; border-right: 0; border-bottom: 0; border-radius: 14px 0 0 0; }
.festive-corner.tr { right: 22px; top: 22px; border-left: 0; border-bottom: 0; border-radius: 0 14px 0 0; }
.festive-corner.bl { left: 22px; bottom: 22px; border-right: 0; border-top: 0; border-radius: 0 0 0 14px; }
.festive-corner.br { right: 22px; bottom: 22px; border-left: 0; border-top: 0; border-radius: 0 0 14px 0; }
@keyframes beam-sway { from { opacity: 0.55; transform: rotate(-10deg) scaleX(1); } to { opacity: 1; transform: rotate(-16deg) scaleX(1.15); } }
@keyframes spark-fall {
  0% { opacity: 0; transform: translateY(-20px) rotate(0deg); }
  12% { opacity: 0.9; }
  88% { opacity: 0.7; }
  100% { opacity: 0; transform: translateY(110vh) rotate(360deg); }
}

/* ===== 极简白昼 ===== */
.theme-minimal { background: linear-gradient(160deg, oklch(98% 0.004 250), oklch(94% 0.008 250)); }
.minimal-blob { position: absolute; border-radius: 50%; filter: blur(70px); opacity: 0.6; }
.blob-a { width: 44vw; height: 44vw; left: -10vw; top: -12vw; background: rgb(59 130 246 / 12%); animation: float-a 18s ease-in-out infinite alternate; }
.blob-b { width: 38vw; height: 38vw; right: -8vw; bottom: -12vw; background: rgb(14 165 233 / 10%); animation: float-b 22s ease-in-out infinite alternate; }
.minimal-ring { position: absolute; left: 50%; top: 50%; border-radius: 50%; border: 1px solid rgb(15 23 42 / 7%); transform: translate(-50%, -50%); }
.mr-a { width: 64vmin; height: 64vmin; }
.mr-b { width: 92vmin; height: 92vmin; border-style: dashed; }
.minimal-lines {
  position: absolute; inset: 0;
  background: linear-gradient(90deg, rgb(15 23 42 / 3%) 1px, transparent 1px) 0 0 / 120px 100%;
}
@keyframes float-a { to { transform: translate(6vw, 5vh); } }
@keyframes float-b { to { transform: translate(-5vw, -6vh); } }
</style>

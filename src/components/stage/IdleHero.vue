<script setup lang="ts">
import { computed } from 'vue'
import giftTech from '@/assets/stage/gift-tech.webp'
import giftFestive from '@/assets/stage/gift-festive.webp'
import { useTheme } from '@/composables/useTheme'

const props = defineProps<{
  activityName: string
  participantCount: number
  prizeCount: number
  precheck: string | null
}>()

const emit = defineEmits<{ start: [] }>()
const theme = useTheme()
const giftSrc = computed(() => (theme.current.value === 'festive' ? giftFestive : giftTech))
const showShortEventTag = computed(() => props.activityName.trim().length > 0 && props.activityName.trim().length <= 12)
</script>

<template>
  <div class="idle-hero" :class="`theme-${theme.current.value}`">
    <div class="hero-title-block">
      <div class="kicker-row">
        <img v-if="theme.logoUrl.value" :src="theme.logoUrl.value" class="hero-logo" alt="活动 Logo" />
        <span class="event-pill">
          <i class="star"></i>
          {{ showShortEventTag ? activityName : '年度盛典 · 幸运时刻' }}
          <i class="star"></i>
        </span>
      </div>

      <div class="title-row">
        <span class="title-beam left"><i></i></span>
        <h1 class="hero-title">幸运抽奖</h1>
        <span class="title-beam right"><i></i></span>
      </div>

      <div class="subtitle-row">
        <span class="sub-line"></span>
        <p class="hero-subtitle">LUCKY DRAW</p>
        <span class="sub-line right"></span>
      </div>
    </div>

    <div class="gift-scene" aria-hidden="true">
      <div class="scene-halo"></div>

      <!-- 后层轨道：在礼盒身后，彗星光带沿椭圆路径滑行，绝不甩出半根直线 -->
      <svg class="orbit-svg back" viewBox="0 0 640 360">
        <defs>
          <filter id="orbitGlow" x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="3.5" result="blur" />
            <feMerge><feMergeNode in="blur" /><feMergeNode in="SourceGraphic" /></feMerge>
          </filter>
        </defs>
        <g transform="rotate(-14 320 180)">
          <ellipse cx="320" cy="180" rx="292" ry="76" class="ring-base" />
          <ellipse cx="320" cy="180" rx="292" ry="76" class="ring-comet" pathLength="540" filter="url(#orbitGlow)">
            <animate attributeName="stroke-dashoffset" from="0" to="-540" dur="7s" repeatCount="indefinite" />
          </ellipse>
        </g>
        <g transform="rotate(11 320 180)" opacity="0.45">
          <ellipse cx="320" cy="180" rx="254" ry="62" class="ring-thin" />
        </g>
      </svg>

      <img class="gift-img" :src="giftSrc" alt="" />
      <div class="gift-platform"></div>

      <!-- 前层轨道弧：只画礼盒下方前半圈，形成穿过礼盒前方的 3D 环绕感 -->
      <svg class="orbit-svg front" viewBox="0 0 640 360">
        <g transform="rotate(-14 320 180)">
          <path d="M 28 180 A 292 76 0 0 0 612 180" pathLength="260" class="front-arc" />
          <path d="M 28 180 A 292 76 0 0 0 612 180" pathLength="260" class="front-comet" filter="url(#frontGlow)">
            <animate attributeName="stroke-dashoffset" from="0" to="-260" dur="7s" repeatCount="indefinite" />
          </path>
        </g>
        <defs>
          <filter id="frontGlow" x="-30%" y="-30%" width="160%" height="160%">
            <feGaussianBlur stdDeviation="4" result="b" />
            <feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge>
          </filter>
        </defs>
      </svg>

      <i class="spark s1"></i><i class="spark s2"></i><i class="spark s3"></i>
      <i class="spark s4"></i><i class="spark s5"></i>
    </div>

    <div class="hero-actions">
      <button class="start-pill" type="button" @click="emit('start')">
        <span class="pill-sheen"></span>
        <span class="pill-text">开始抽奖</span>
      </button>

      <div class="meta-chips">
        <span class="meta-chip">
          <svg viewBox="0 0 24 24" class="chip-icon" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="9" cy="8" r="3.5" /><path d="M2.5 20c0-3.6 2.9-6 6.5-6s6.5 2.4 6.5 6" /><path d="M16 5.5a3 3 0 0 1 0 5.5M18.5 14.5c2 .8 3 2.6 3 5.5" /></svg>
          {{ participantCount }} 位参与者
        </span>
        <span class="chip-divider"></span>
        <span class="meta-chip">
          <svg viewBox="0 0 24 24" class="chip-icon" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M8 21h8M12 17v4M7 4h10v6a5 5 0 0 1-10 0V4z" /><path d="M7 6H4v2a3 3 0 0 0 3 3M17 6h3v2a3 3 0 0 1-3 3" /></svg>
          {{ prizeCount }} 个奖项 · 按排名依次抽取
        </span>
      </div>

      <p class="hint-line">使用说明：点击「开始抽奖」或按 Space 键启动，抽完后可导出中奖名单</p>

      <div v-if="precheck" class="precheck-card" role="status">
        <div class="precheck-main">
          <span class="warn-icon">!</span>
          <span>{{ precheck }}</span>
        </div>
        <p class="precheck-sub">
          {{ precheck.includes('可抽名额不足') ? '建议：增加参与名单、调少奖项人数，或在设置中关闭「每人最多中奖一次」' : '请前往右上角「设置」完善名单与奖项配置后再开始' }}
        </p>
      </div>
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
  padding: 4px 0 14px;
  gap: 2px;
}
.hero-title-block { display: flex; flex-direction: column; align-items: center; }
.kicker-row { display: flex; align-items: center; justify-content: center; gap: 12px; margin-bottom: 12px; }
.hero-logo {
  height: 38px;
  max-width: 130px;
  object-fit: contain;
  filter: drop-shadow(0 0 14px color-mix(in oklch, var(--color-accent), transparent 60%));
}
.event-pill {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  padding: 5px 16px;
  border-radius: 999px;
  border: 1px solid color-mix(in oklch, var(--color-accent), transparent 72%);
  background: color-mix(in oklch, var(--color-surface), transparent 78%);
  font-size: 0.78rem;
  letter-spacing: 0.3em;
  text-indent: 0.1em;
  color: color-mix(in oklch, var(--color-accent), white 30%);
}
.star {
  width: 5px; height: 5px;
  transform: rotate(45deg);
  background: currentColor;
  box-shadow: 0 0 8px currentColor;
}
.title-row { display: flex; align-items: center; justify-content: center; gap: 28px; }
.hero-title {
  position: relative;
  font-size: clamp(3rem, 6.2vw, 5.4rem);
  font-weight: 900;
  font-style: italic;
  letter-spacing: 0.12em;
  line-height: 1.08;
  padding-right: 0.12em;
  background: linear-gradient(110deg, #dbeafe 0%, #ffffff 28%, #93c5fd 50%, #ffffff 72%, #bfdbfe 100%);
  background-size: 220% 100%;
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
  animation: title-shimmer 5.5s ease-in-out infinite;
  filter: drop-shadow(0 0 26px color-mix(in oklch, var(--color-accent), transparent 62%));
}
.theme-festive .hero-title {
  background-image: linear-gradient(110deg, #fde68a 0%, #fffbeb 30%, #fbbf24 52%, #fffbeb 74%, #fcd34d 100%);
  -webkit-background-clip: text;
  background-clip: text;
  font-style: normal;
}
.theme-minimal .hero-title {
  background-image: linear-gradient(180deg, #0f172a, #1d4ed8);
  background-size: 100% 100%;
  animation: none;
  -webkit-background-clip: text;
  background-clip: text;
  filter: none;
}
.title-beam {
  position: relative;
  width: clamp(56px, 9vw, 150px);
  height: 3px;
  border-radius: 999px;
  background: linear-gradient(90deg, transparent, var(--color-accent));
  box-shadow: 0 0 16px color-mix(in oklch, var(--color-accent), transparent 20%);
}
.title-beam i {
  position: absolute;
  right: -3px;
  top: -3.5px;
  width: 10px; height: 10px;
  transform: rotate(45deg);
  background: #ffffff;
  box-shadow: 0 0 12px var(--color-accent), 0 0 22px var(--color-accent);
}
.title-beam.right { transform: scaleX(-1); }
.subtitle-row { display: flex; align-items: center; gap: 18px; margin-top: 12px; }
.sub-line { width: 44px; height: 1px; background: linear-gradient(90deg, transparent, color-mix(in oklch, var(--color-accent), transparent 30%)); }
.sub-line.right { transform: scaleX(-1); }
.hero-subtitle {
  font-family: var(--font-number);
  font-size: clamp(0.88rem, 1.2vw, 1.12rem);
  font-weight: 600;
  letter-spacing: 0.72em;
  padding-left: 0.72em;
  color: color-mix(in oklch, var(--color-text), transparent 22%);
}

.gift-scene {
  position: relative;
  width: min(50vh, 430px);
  height: min(39vh, 330px);
  display: grid;
  place-items: center;
  margin: 6px 0 2px;
}
.gift-img {
  position: relative;
  z-index: 2;
  width: 88%;
  height: 88%;
  object-fit: contain;
  animation: gift-float 4.2s ease-in-out infinite;
  filter: drop-shadow(0 18px 34px color-mix(in oklch, var(--color-accent), transparent 65%));
}
.theme-minimal .gift-img { width: 74%; height: 74%; }
.scene-halo {
  position: absolute;
  width: 100%;
  height: 80%;
  border-radius: 50%;
  background: radial-gradient(circle, color-mix(in oklch, var(--color-accent), transparent 68%), transparent 68%);
}
.orbit-svg {
  position: absolute;
  left: 50%;
  top: 50%;
  width: 138%;
  height: auto;
  aspect-ratio: 640 / 360;
  transform: translate(-50%, -50%);
  pointer-events: none;
  overflow: visible;
}
.orbit-svg.back { z-index: 1; }
.orbit-svg.front { z-index: 3; }
.ring-base {
  fill: none;
  stroke: var(--color-accent);
  stroke-width: 1.4;
  opacity: 0.38;
}
.ring-thin {
  fill: none;
  stroke: var(--color-accent);
  stroke-width: 1;
  opacity: 0.6;
}
.ring-comet {
  fill: none;
  stroke: color-mix(in oklch, var(--color-accent), white 35%);
  stroke-width: 3;
  stroke-linecap: round;
  stroke-dasharray: 56 484;
}
.front-arc {
  fill: none;
  stroke: color-mix(in oklch, var(--color-accent), transparent 25%);
  stroke-width: 2;
  stroke-linecap: round;
  opacity: 0.65;
}
.front-comet {
  fill: none;
  stroke: #ffffff;
  stroke-width: 4;
  stroke-linecap: round;
  stroke-dasharray: 34 226;
}
.theme-festive .front-comet { stroke: #fde68a; }
.theme-minimal .ring-comet, .theme-minimal .front-comet { stroke: #2563eb; }
.gift-platform {
  position: absolute;
  z-index: 1;
  bottom: 2%;
  width: 72%;
  height: 13%;
  border-radius: 50%;
  background: radial-gradient(ellipse at center, color-mix(in oklch, var(--color-accent), transparent 35%), transparent 72%);
  filter: blur(1px);
}
.spark {
  position: absolute;
  z-index: 4;
  width: 5px; height: 5px;
  border-radius: 50%;
  background: color-mix(in oklch, var(--color-accent), white 50%);
  box-shadow: 0 0 10px var(--color-accent);
  animation: twinkle 3s ease-in-out infinite;
}
.s1 { left: 14%; top: 26%; animation-delay: 0s; }
.s2 { left: 84%; top: 22%; animation-delay: -0.8s; }
.s3 { left: 88%; top: 62%; animation-delay: -1.6s; }
.s4 { left: 10%; top: 68%; animation-delay: -2.2s; }
.s5 { left: 66%; top: 12%; animation-delay: -1.2s; }

.hero-actions { display: flex; flex-direction: column; align-items: center; gap: 14px; margin-top: 6px; }
.start-pill {
  position: relative;
  overflow: hidden;
  min-width: 330px;
  padding: 18px 64px;
  border-radius: 999px;
  border: 1.5px solid color-mix(in oklch, var(--color-accent), white 25%);
  background: linear-gradient(135deg, #2563eb, #0ea5e9);
  color: #fff;
  box-shadow:
    0 0 0 6px color-mix(in oklch, var(--color-accent), transparent 90%),
    0 0 38px color-mix(in oklch, var(--color-accent), transparent 45%);
  transition: transform var(--anim-duration-fast), box-shadow var(--anim-duration-fast);
}
.pill-text {
  position: relative;
  font-size: 1.42rem;
  font-weight: 800;
  letter-spacing: 0.32em;
  text-indent: 0.32em;
}
.start-pill:hover {
  transform: translateY(-2px) scale(1.03);
  box-shadow:
    0 0 0 9px color-mix(in oklch, var(--color-accent), transparent 86%),
    0 0 54px color-mix(in oklch, var(--color-accent), transparent 30%);
}
.start-pill:active { transform: translateY(0) scale(0.99); }
.theme-festive .start-pill { background: linear-gradient(135deg, #dc2626, #b91c1c 55%, #ea580c); }
.theme-minimal .start-pill { background: linear-gradient(135deg, #1e293b, #1d4ed8); box-shadow: 0 14px 32px rgb(37 99 235 / 22%); }
.pill-sheen {
  position: absolute;
  inset: -60% -20%;
  background: linear-gradient(100deg, transparent 35%, rgb(255 255 255 / 26%) 50%, transparent 65%);
  transform: translateX(-70%);
  animation: sheen-move 3.4s ease-in-out infinite;
}
.meta-chips {
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 7px 20px;
  border-radius: 999px;
  border: 1px solid color-mix(in oklch, var(--color-border), transparent 20%);
  background: color-mix(in oklch, var(--color-surface), transparent 78%);
  backdrop-filter: blur(8px);
  font-size: 0.86rem;
  color: var(--color-text);
  letter-spacing: 0.04em;
}
.meta-chip { display: inline-flex; align-items: center; gap: 7px; }
.chip-icon { width: 16px; height: 16px; color: var(--color-accent); }
.chip-divider { width: 1px; height: 14px; background: var(--color-border); }
.hint-line {
  font-size: 0.78rem;
  letter-spacing: 0.06em;
  color: var(--color-text-muted);
  opacity: 0.9;
}
.precheck-card {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 5px;
  max-width: min(680px, 90vw);
  padding: 12px 22px;
  border-radius: 16px;
  border: 1px solid color-mix(in oklch, #f59e0b, transparent 45%);
  background: color-mix(in oklch, #f59e0b, transparent 86%);
  backdrop-filter: blur(12px);
  text-align: center;
  text-wrap: pretty;
}
.precheck-main {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  font-size: 0.92rem;
  font-weight: 700;
  color: color-mix(in oklch, #fbbf24, white 20%);
}
.theme-minimal .precheck-main { color: #b45309; }
.warn-icon {
  display: inline-grid;
  place-items: center;
  width: 18px; height: 18px;
  border-radius: 50%;
  background: #f59e0b;
  color: #fff;
  font-size: 0.74rem;
  font-weight: 900;
  flex-shrink: 0;
}
.precheck-sub { font-size: 0.8rem; line-height: 1.5; color: var(--color-text-muted); }

@keyframes title-shimmer {
  0%, 100% { background-position: 0% 50%; }
  50% { background-position: 100% 50%; }
}
@keyframes gift-float {
  0%, 100% { transform: translateY(0) rotate(-1.5deg); }
  50% { transform: translateY(-13px) rotate(1.5deg); }
}
@keyframes twinkle { 0%, 100% { opacity: 0.2; transform: scale(0.8); } 50% { opacity: 1; transform: scale(1.2); } }
@keyframes sheen-move { 0%, 40% { transform: translateX(-70%); } 100% { transform: translateX(70%); } }
@media (prefers-reduced-motion: reduce) {
  .hero-title, .spark, .gift-img, .pill-sheen { animation: none; }
}
</style>

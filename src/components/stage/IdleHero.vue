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
const hudMatrix = Array.from({ length: 36 }, (_, i) => i + 1)
const hudBars = Array.from({ length: 9 }, (_, i) => 26 + ((i * 19 + 11) % 64))

function seeded(i: number, salt: number): number {
  const x = Math.sin(i * 12.9898 + salt * 78.233) * 43758.5453
  return x - Math.floor(x)
}

/** 星际深空：持续飘落的星芒（确定性分布，不用 Math.random） */
const fallingStars = Array.from({ length: 24 }, (_, i) => ({
  left: seeded(i + 1, 1) * 100,
  delay: -seeded(i + 1, 2) * 10,
  dur: 6 + seeded(i + 1, 3) * 5,
  size: 6 + seeded(i + 1, 4) * 12,
  drift: seeded(i + 1, 5) * 90 - 45,
  rot: seeded(i + 1, 6) * 180,
}))

/** 盛典金红：持续掉落的红包、钱币与人民币（0 红包 / 1 钱币 / 2 人民币） */
const fallingFestive = Array.from({ length: 30 }, (_, i) => ({
  kind: i % 3,
  left: seeded(i + 7, 1) * 100,
  delay: -seeded(i + 7, 2) * 14,
  dur: 8 + seeded(i + 7, 3) * 7,
  scale: 0.85 + seeded(i + 7, 4) * 0.5,
  drift: seeded(i + 7, 5) * 130 - 65,
  rot: seeded(i + 7, 6) * 360,
}))
</script>

<template>
  <div class="idle-hero" :class="`theme-${theme.current.value}`">
    <!-- 🌌 星际深空：全息 HUD 仪表盘边饰 -->
    <template v-if="theme.current.value === 'tech'">
      <div class="tech-hud" aria-hidden="true">
        <div class="hud-top-rule"></div>
        <i class="hud-corner tl"></i><i class="hud-corner tr"></i>
        <i class="hud-corner bl"></i><i class="hud-corner br"></i>

        <div class="hud-rings">
          <span class="hr r1"></span><span class="hr r2"></span><span class="hr r3"></span>
        </div>

        <aside class="hud-side left">
          <div class="hud-panel radar-panel">
            <div class="hud-head"><span>SYS · RADAR</span><i></i></div>
            <div class="radar">
              <span class="rr r1"></span><span class="rr r2"></span><span class="rr r3"></span>
              <span class="radar-sweep"></span>
              <span class="blip b1"></span><span class="blip b2"></span><span class="blip b3"></span>
            </div>
            <div class="radar-meta"><span>SCAN <b>ON</b></span><span>LOCK <b>98%</b></span></div>
          </div>
          <div class="hud-panel matrix-panel">
            <div class="hud-head"><span>DATA · MATRIX</span><i></i></div>
            <div class="matrix">
              <i v-for="n in hudMatrix" :key="n" :class="{ on: n % 3 === 0 || n % 7 === 0 || n % 11 === 0 }"></i>
            </div>
            <div class="hud-bars"><span v-for="(h, i) in hudBars" :key="i" :style="{ height: `${h}%` }"></span></div>
          </div>
          <div class="hud-panel readout-panel">
            <div class="hud-head"><span>LIVE · STATUS</span><i></i></div>
            <div class="hud-lines"><span></span><span></span><span></span></div>
            <div class="hud-counts">
              <div><small>参与者</small><strong>{{ participantCount }}</strong></div>
              <div><small>奖项</small><strong>{{ prizeCount }}</strong></div>
            </div>
          </div>
        </aside>

        <aside class="hud-side right">
          <div class="hud-panel matrix-panel">
            <div class="hud-head"><i></i><span>PRIZE · MATRIX</span></div>
            <div class="matrix">
              <i v-for="n in hudMatrix" :key="n" :class="{ on: n % 4 === 0 || n % 9 === 0 }"></i>
            </div>
            <div class="hud-bars"><span v-for="(h, i) in hudBars" :key="i" :style="{ height: `${h}%` }"></span></div>
          </div>
          <div class="hud-panel radar-panel">
            <div class="hud-head"><span>ENERGY · CORE</span><i></i></div>
            <div class="radar alt">
              <span class="rr r1"></span><span class="rr r2"></span><span class="rr r3"></span>
              <span class="radar-sweep reverse"></span>
              <span class="blip b1"></span><span class="blip b2"></span>
            </div>
            <div class="radar-meta"><span>POWER <b>100%</b></span><span>SYNC <b>OK</b></span></div>
          </div>
          <div class="hud-panel readout-panel">
            <div class="hud-head"><i></i><span>ANNUAL · GALA</span></div>
            <div class="hud-lines"><span></span><span></span><span></span></div>
            <div class="radar-meta"><span>MODE <b>LUCKY</b></span><span>READY <b>GO</b></span></div>
          </div>
        </aside>

        <div class="hud-bottom">
          <span class="hud-status"><i></i> SYSTEM READY</span>
          <div class="hud-segments"><i v-for="n in 14" :key="n" :class="{ hot: n % 3 !== 0 }"></i></div>
          <span class="hud-status">LUCKY DRAW // LIVE</span>
        </div>

        <div class="tech-star-fall" aria-hidden="true">
          <span
            v-for="(s, i) in fallingStars"
            :key="i"
            class="fall-star"
            :style="{
              left: `${s.left}%`,
              animationDelay: `${s.delay}s`,
              animationDuration: `${s.dur}s`,
              width: `${s.size}px`,
              height: `${s.size}px`,
              '--drift': `${s.drift}px`,
              '--rot': `${s.rot}deg`,
            }"
          ></span>
        </div>
      </div>
    </template>

    <!-- 🏮 盛典金红：对联 + 宫灯 -->
    <template v-else-if="theme.current.value === 'festive'">
      <div class="festive-decor" aria-hidden="true">
        <div class="lantern lantern-left">
          <span class="lantern-string"></span>
          <div class="lantern-body"><span>福</span></div>
          <span class="lantern-tassel"></span>
        </div>
        <div class="lantern lantern-right">
          <span class="lantern-string"></span>
          <div class="lantern-body"><span>春</span></div>
          <span class="lantern-tassel"></span>
        </div>
        <div class="couplet couplet-right">
          <span class="couplet-rod"></span>
          <div class="couplet-paper"><small>上联</small><strong>欢歌笑语迎新春</strong></div>
          <span class="couplet-rod"></span>
        </div>
        <div class="couplet couplet-left">
          <span class="couplet-rod"></span>
          <div class="couplet-paper"><small>下联</small><strong>同心聚力创佳绩</strong></div>
          <span class="couplet-rod"></span>
        </div>

        <div class="festive-fall" aria-hidden="true">
          <span
            v-for="(f, i) in fallingFestive"
            :key="i"
            class="fall-piece"
            :class="f.kind === 0 ? 'envelope' : f.kind === 1 ? 'coin' : 'note'"
            :style="{
              left: `${f.left}%`,
              animationDelay: `${f.delay}s`,
              animationDuration: `${f.dur}s`,
              '--s': f.scale,
              '--drift': `${f.drift}px`,
              '--rot': `${f.rot}deg`,
            }"
          >
            <template v-if="f.kind === 0"><b>福</b><i></i></template>
            <template v-else-if="f.kind === 1"><b>¥</b></template>
            <template v-else><b>¥100</b><i></i></template>
          </span>
        </div>
      </div>
    </template>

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

      <div v-if="theme.current.value === 'tech'" class="holo-chips" aria-hidden="true">
        <span class="holo-chip hc1">LUCKY // 88%</span>
        <span class="holo-chip hc2">GIFT · 01</span>
        <span class="holo-chip hc3">SYNC · OK</span>
      </div>
      <div v-if="theme.current.value === 'festive'" class="festive-rays" aria-hidden="true"></div>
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
.hero-title-block { position: relative; display: flex; flex-direction: column; align-items: center; }
.hero-title-block::before {
  content: '';
  position: absolute;
  inset: -34px -120px -26px;
  background: radial-gradient(ellipse at 50% 50%, color-mix(in oklch, var(--color-accent), transparent 78%), transparent 68%);
  filter: blur(8px);
  z-index: -1;
  pointer-events: none;
}
.theme-festive .hero-title-block::before {
  background: radial-gradient(ellipse at 50% 50%, rgb(251 191 36 / 22%), transparent 68%);
}
.theme-minimal .hero-title-block::before { display: none; }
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
.theme-tech .gift-scene { margin: 2px 0 24px; }
.theme-festive .gift-scene { margin: 4px 0 12px; }
.theme-tech .gift-img {
  width: 86%;
  height: 86%;
  filter:
    drop-shadow(0 0 30px rgb(56 189 248 / 58%))
    drop-shadow(0 22px 40px rgb(15 45 110 / 72%));
}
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

/* ================= 🌌 星际深空 · HUD 仪表盘装饰 ================= */
.tech-hud {
  position: fixed;
  inset: 0;
  z-index: -1;
  overflow: hidden;
  pointer-events: none;
  color: var(--color-accent);
  font-family: var(--font-number);
}
.hud-top-rule {
  position: absolute;
  top: 78px;
  left: 4vw;
  right: 4vw;
  height: 1px;
  background: linear-gradient(90deg, transparent, rgb(56 189 248 / 42%) 16%, rgb(125 211 252 / 78%) 50%, rgb(56 189 248 / 42%) 84%, transparent);
  box-shadow: 0 0 12px rgb(56 189 248 / 35%);
}
.hud-top-rule::before,
.hud-top-rule::after {
  content: '';
  position: absolute;
  top: -2px;
  width: 64px;
  height: 5px;
  border-radius: 2px;
  background: linear-gradient(90deg, transparent, #7dd3fc);
  opacity: 0.7;
}
.hud-top-rule::before { left: 7%; }
.hud-top-rule::after { right: 7%; transform: scaleX(-1); }
.hud-corner {
  position: absolute;
  width: 92px;
  height: 92px;
  border: 1.5px solid rgb(125 211 252 / 42%);
  opacity: 0.75;
}
.hud-corner.tl { left: 22px; top: 78px; border-right: 0; border-bottom: 0; border-top-left-radius: 14px; }
.hud-corner.tr { right: 22px; top: 78px; border-left: 0; border-bottom: 0; border-top-right-radius: 14px; }
.hud-corner.bl { left: 22px; bottom: 18px; border-right: 0; border-top: 0; border-bottom-left-radius: 14px; }
.hud-corner.br { right: 22px; bottom: 18px; border-left: 0; border-top: 0; border-bottom-right-radius: 14px; }

.hud-rings {
  position: absolute;
  left: 50%;
  top: 46%;
  width: min(76vw, 900px);
  aspect-ratio: 1;
  transform: translate(-50%, -50%);
  opacity: 0.75;
}
.hud-rings .hr {
  position: absolute;
  border-radius: 50%;
  border: 1px solid rgb(56 189 248 / 14%);
}
.hud-rings .r1 { inset: 0; border-style: dashed; animation: spin-slow 80s linear infinite; }
.hud-rings .r2 { inset: 11%; border-color: rgb(125 211 252 / 16%); border-top-color: rgb(125 211 252 / 38%); animation: spin-slow 52s linear infinite reverse; }
.hud-rings .r3 { inset: 24%; border-style: dashed; border-color: rgb(129 140 248 / 16%); animation: spin-slow 96s linear infinite; }

.hud-side {
  position: absolute;
  top: 50%;
  transform: translateY(-50%);
  width: clamp(150px, 14.5vw, 228px);
  display: flex;
  flex-direction: column;
  gap: 16px;
  opacity: 0.86;
}
.hud-side.left { left: clamp(20px, 3vw, 48px); }
.hud-side.right { right: clamp(20px, 3vw, 48px); }
.hud-panel {
  position: relative;
  padding: 10px 11px 11px;
  border: 1px solid rgb(56 189 248 / 28%);
  background: linear-gradient(155deg, rgb(8 32 68 / 58%), rgb(3 12 32 / 46%));
  box-shadow: inset 0 0 22px rgb(56 189 248 / 7%), 0 0 24px rgb(37 99 235 / 10%);
  backdrop-filter: blur(3px);
  clip-path: polygon(0 10px, 10px 0, 100% 0, 100% calc(100% - 10px), calc(100% - 10px) 100%, 0 100%);
}
.hud-panel::before {
  content: '';
  position: absolute;
  left: 0;
  top: 0;
  width: 36px;
  height: 2px;
  background: linear-gradient(90deg, #7dd3fc, transparent);
  opacity: 0.8;
}
.hud-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-bottom: 8px;
  font-size: 0.58rem;
  letter-spacing: 0.2em;
  color: rgb(125 211 252 / 78%);
  white-space: nowrap;
}
.hud-head i {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: #7dd3fc;
  box-shadow: 0 0 10px #38bdf8;
  animation: hud-blink 1.8s ease-in-out infinite;
}
.hud-side.right .hud-head { flex-direction: row-reverse; }
.radar {
  position: relative;
  width: 96px;
  height: 96px;
  margin: 2px auto 8px;
  border-radius: 50%;
  border: 1px solid rgb(56 189 248 / 45%);
  box-shadow: inset 0 0 18px rgb(56 189 248 / 18%), 0 0 16px rgb(56 189 248 / 15%);
  overflow: hidden;
}
.radar.alt { width: 86px; height: 86px; margin-left: auto; margin-right: 0; }
.radar .rr { position: absolute; border-radius: 50%; border: 1px solid rgb(125 211 252 / 22%); }
.radar .rr.r1 { inset: 14%; }
.radar .rr.r2 { inset: 31%; }
.radar .rr.r3 { inset: 47%; border-color: rgb(125 211 252 / 48%); }
.radar::before,
.radar::after { content: ''; position: absolute; background: rgb(125 211 252 / 18%); }
.radar::before { left: 50%; top: 8%; bottom: 8%; width: 1px; }
.radar::after { top: 50%; left: 8%; right: 8%; height: 1px; }
.radar-sweep {
  position: absolute;
  inset: 0;
  border-radius: 50%;
  background: conic-gradient(from 0deg, rgb(56 189 248 / 42%), transparent 24%);
  animation: radar-spin 4.6s linear infinite;
}
.radar-sweep.reverse { animation-direction: reverse; animation-duration: 6.2s; }
.blip {
  position: absolute;
  width: 5px;
  height: 5px;
  border-radius: 50%;
  background: #bae6fd;
  box-shadow: 0 0 8px #38bdf8;
  animation: hud-blink 1.8s ease-in-out infinite;
}
.blip.b1 { left: 32%; top: 58%; }
.blip.b2 { left: 64%; top: 34%; animation-delay: -0.6s; }
.blip.b3 { left: 54%; top: 66%; animation-delay: -1.1s; }
.radar-meta {
  display: flex;
  justify-content: space-between;
  gap: 6px;
  font-size: 0.54rem;
  letter-spacing: 0.12em;
  color: rgb(148 210 240 / 62%);
  white-space: nowrap;
}
.radar-meta b { color: #bae6fd; font-weight: 700; }
.matrix { display: grid; grid-template-columns: repeat(9, 1fr); gap: 3px; margin-bottom: 10px; }
.matrix i { height: 7px; border-radius: 1.5px; background: rgb(56 189 248 / 10%); }
.matrix i.on {
  background: linear-gradient(180deg, #7dd3fc, rgb(37 99 235 / 62%));
  box-shadow: 0 0 6px rgb(56 189 248 / 45%);
  animation: matrix-pulse 2.4s ease-in-out infinite;
}
.matrix i.on:nth-child(3n) { animation-delay: -0.6s; }
.matrix i.on:nth-child(3n + 1) { animation-delay: -1.2s; }
.hud-bars { display: flex; align-items: flex-end; gap: 4px; height: 36px; }
.hud-bars span {
  flex: 1;
  border-radius: 2px 2px 0 0;
  background: linear-gradient(180deg, rgb(125 211 252 / 82%), rgb(37 99 235 / 22%));
  opacity: 0.68;
}
.hud-lines { display: flex; flex-direction: column; gap: 5px; margin-bottom: 9px; }
.hud-lines span { height: 3px; border-radius: 99px; background: linear-gradient(90deg, rgb(125 211 252 / 42%), transparent); }
.hud-lines span:nth-child(1) { width: 86%; }
.hud-lines span:nth-child(2) { width: 64%; }
.hud-lines span:nth-child(3) { width: 42%; }
.hud-counts { display: flex; gap: 8px; }
.hud-counts div {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 1px;
  padding: 6px 8px;
  border: 1px solid rgb(56 189 248 / 18%);
  background: rgb(4 16 38 / 42%);
}
.hud-counts small { font-size: 0.54rem; letter-spacing: 0.14em; color: rgb(148 210 240 / 65%); }
.hud-counts strong { font-size: 0.98rem; color: #bae6fd; font-weight: 800; }
.hud-bottom {
  position: absolute;
  left: clamp(32px, 4vw, 64px);
  right: clamp(32px, 4vw, 64px);
  bottom: 14px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  font-size: 0.54rem;
  letter-spacing: 0.2em;
  color: rgb(125 211 252 / 58%);
}
.hud-status { display: inline-flex; align-items: center; gap: 7px; white-space: nowrap; }
.hud-status i { width: 5px; height: 5px; border-radius: 50%; background: #38bdf8; box-shadow: 0 0 8px #38bdf8; animation: hud-blink 1.6s ease-in-out infinite; }
.hud-segments { display: flex; align-items: center; justify-content: center; gap: 4px; flex: 1; max-width: 420px; }
.hud-segments i { height: 3px; flex: 1; border-radius: 99px; background: rgb(56 189 248 / 14%); }
.hud-segments i.hot { background: linear-gradient(90deg, rgb(56 189 248 / 70%), rgb(129 140 248 / 52%)); box-shadow: 0 0 6px rgb(56 189 248 / 35%); }
.holo-chips { position: absolute; inset: 0; z-index: 4; pointer-events: none; }
.holo-chip {
  position: absolute;
  padding: 4px 10px;
  border-radius: 6px;
  border: 1px solid rgb(125 211 252 / 40%);
  background: rgb(5 22 48 / 68%);
  color: #bae6fd;
  font-family: var(--font-number);
  font-size: 0.6rem;
  letter-spacing: 0.12em;
  white-space: nowrap;
  box-shadow: 0 0 16px rgb(56 189 248 / 22%);
  backdrop-filter: blur(4px);
  animation: chip-float 5.2s ease-in-out infinite;
}
.holo-chip.hc1 { left: -3%; top: 22%; }
.holo-chip.hc2 { right: -2%; top: 15%; animation-delay: -1.6s; }
.holo-chip.hc3 { right: 0; bottom: 18%; animation-delay: -3s; }

/* ================= 🏮 盛典金红 · 对联与宫灯 ================= */
.festive-decor {
  position: fixed;
  inset: 0;
  z-index: -1;
  overflow: hidden;
  pointer-events: none;
  color: #fde68a;
}
.lantern {
  position: absolute;
  top: clamp(72px, 9vh, 104px);
  display: flex;
  flex-direction: column;
  align-items: center;
  transform-origin: 50% 0;
  animation: lantern-sway 5.6s ease-in-out infinite alternate;
  filter: drop-shadow(0 10px 20px rgb(0 0 0 / 38%));
}
.lantern-left { left: clamp(12vw, 14.5vw, 17vw); }
.lantern-right { right: clamp(12vw, 14.5vw, 17vw); animation-delay: -2.6s; }
.lantern-string { width: 2px; height: clamp(22px, 4vh, 40px); background: linear-gradient(180deg, rgb(251 191 36 / 20%), #fbbf24); }
.lantern-body {
  position: relative;
  width: clamp(56px, 5vw, 74px);
  height: clamp(64px, 5.8vw, 86px);
  border-radius: 46% / 42%;
  display: grid;
  place-items: center;
  background: radial-gradient(circle at 35% 30%, #f87171, #dc2626 46%, #991b1b 100%);
  border-top: 4px solid #fbbf24;
  border-bottom: 4px solid #fbbf24;
  box-shadow: 0 0 34px rgb(248 113 113 / 52%), inset 0 0 18px rgb(253 224 71 / 25%);
}
.lantern-body::before {
  content: '';
  position: absolute;
  inset: 2px 10px;
  border-left: 1px solid rgb(253 224 71 / 35%);
  border-right: 1px solid rgb(253 224 71 / 35%);
  border-radius: 50%;
}
.lantern-body span {
  position: relative;
  font-family: 'STKaiti', 'KaiTi', 'Songti SC', serif;
  font-size: clamp(1.45rem, 2.5vw, 1.95rem);
  font-weight: 900;
  color: #fde68a;
  text-shadow: 0 0 14px rgb(251 191 36 / 65%);
}
.lantern-tassel {
  position: relative;
  width: 6px;
  height: clamp(34px, 5vh, 52px);
  border-radius: 0 0 4px 4px;
  background: linear-gradient(180deg, #fbbf24, #dc2626 55%, #fbbf24);
  box-shadow: 0 0 10px rgb(251 191 36 / 35%);
}
.lantern-tassel::before {
  content: '';
  position: absolute;
  left: -5px;
  top: -5px;
  width: 16px;
  height: 8px;
  border-radius: 4px;
  background: linear-gradient(180deg, #fde68a, #b45309);
}
.couplet {
  position: absolute;
  top: 50%;
  transform: translateY(-46%);
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
  filter: drop-shadow(0 10px 24px rgb(0 0 0 / 45%));
}
.couplet-left { left: clamp(18px, 3.2vw, 56px); }
.couplet-right { right: clamp(18px, 3.2vw, 56px); }
.couplet-rod {
  width: clamp(54px, 4.4vw, 72px);
  height: 9px;
  border-radius: 4px;
  background: linear-gradient(180deg, #fde68a, #b45309 55%, #fbbf24);
  box-shadow: 0 0 12px rgb(251 191 36 / 45%);
}
.couplet-paper {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;
  padding: 13px 9px;
  border-radius: 6px;
  border: 2px solid rgb(251 191 36 / 78%);
  outline: 1px solid rgb(253 230 138 / 30%);
  outline-offset: -6px;
  background: linear-gradient(180deg, #b91c1c, #991b1b 45%, #7f1d1d);
  box-shadow: inset 0 0 18px rgb(0 0 0 / 35%), 0 0 26px rgb(185 28 28 / 45%);
}
.couplet-paper small {
  writing-mode: vertical-rl;
  font-size: 0.58rem;
  letter-spacing: 0.3em;
  color: rgb(253 230 138 / 65%);
}
.couplet-paper strong {
  writing-mode: vertical-rl;
  font-family: 'STKaiti', 'KaiTi', 'Songti SC', serif;
  font-size: clamp(0.96rem, 1.5vw, 1.34rem);
  font-weight: 800;
  letter-spacing: 0.22em;
  line-height: 1.1;
  color: #fde68a;
  text-shadow: 0 1px 0 rgb(120 20 20 / 80%), 0 0 12px rgb(251 191 36 / 35%);
  white-space: nowrap;
}
.festive-rays {
  position: absolute;
  z-index: 0;
  left: 50%;
  top: 50%;
  width: 152%;
  aspect-ratio: 1;
  transform: translate(-50%, -50%);
  border-radius: 50%;
  background: conic-gradient(
    from 0deg,
    transparent 0 8%,
    rgb(251 191 36 / 12%) 9% 10%,
    transparent 11% 20%,
    rgb(251 191 36 / 10%) 21% 22%,
    transparent 23% 34%,
    rgb(251 191 36 / 11%) 35% 36%,
    transparent 37% 100%
  );
  mask-image: radial-gradient(circle, transparent 32%, #000 44%, transparent 72%);
  animation: spin-slow 48s linear infinite;
  pointer-events: none;
}

/* 🌌 蓝色主题：持续掉落星星 */
.tech-star-fall { position: absolute; inset: 0; overflow: hidden; pointer-events: none; }
.fall-star {
  position: absolute;
  top: -48px;
  clip-path: polygon(50% 0, 61% 39%, 100% 50%, 61% 61%, 50% 100%, 39% 61%, 0 50%, 39% 39%);
  background: linear-gradient(180deg, #ffffff, #7dd3fc 65%, #38bdf8);
  box-shadow: 0 0 12px #38bdf8;
  opacity: 0;
  animation-name: star-fall;
  animation-timing-function: linear;
  animation-iteration-count: infinite;
  will-change: transform, opacity;
}
@keyframes star-fall {
  0% { transform: translate3d(0, -12vh, 0) rotate(0deg) scale(0.7); opacity: 0; }
  9% { opacity: 0.92; }
  85% { opacity: 0.75; }
  100% { transform: translate3d(var(--drift), 112vh, 0) rotate(var(--rot)) scale(1.05); opacity: 0; }
}

/* 🏮 红色主题：持续掉落红包 / 钱币 / 人民币 */
.festive-fall { position: absolute; inset: 0; overflow: hidden; pointer-events: none; }
.fall-piece {
  position: absolute;
  top: -90px;
  display: grid;
  place-items: center;
  opacity: 0;
  animation-name: festive-fall;
  animation-timing-function: linear;
  animation-iteration-count: infinite;
  will-change: transform, opacity;
}
@keyframes festive-fall {
  0% { transform: translate3d(0, -14vh, 0) rotate(0deg); opacity: 0; }
  7% { opacity: 0.96; }
  90% { opacity: 0.9; }
  100% { transform: translate3d(var(--drift), 114vh, 0) rotate(var(--rot)); opacity: 0; }
}
.fall-piece.envelope {
  position: relative;
  width: calc(24px * var(--s));
  height: calc(33px * var(--s));
  border-radius: calc(4px * var(--s));
  background: linear-gradient(160deg, #ef4444, #b91c1c 58%, #991b1b);
  border: 1px solid rgb(253 230 138 / 80%);
  box-shadow: 0 0 calc(12px * var(--s)) rgb(239 68 68 / 55%), inset 0 0 8px rgb(0 0 0 / 26%);
}
.fall-piece.envelope i {
  position: absolute;
  left: 0;
  right: 0;
  top: 0;
  height: 44%;
  background: linear-gradient(180deg, #fde68a, #f59e0b);
  clip-path: polygon(0 0, 100% 0, 50% 100%);
  opacity: 0.92;
  border-radius: calc(4px * var(--s)) calc(4px * var(--s)) 0 0;
}
.fall-piece.envelope b {
  position: relative;
  z-index: 1;
  margin-top: 30%;
  width: calc(14px * var(--s));
  height: calc(14px * var(--s));
  display: grid;
  place-items: center;
  border-radius: 50%;
  background: radial-gradient(circle at 35% 30%, #fff7d6, #fbbf24 62%, #d97706);
  color: #991b1b;
  font-family: 'STKaiti', 'KaiTi', 'Songti SC', serif;
  font-size: calc(9px * var(--s));
  font-weight: 900;
  line-height: 1;
}
.fall-piece.coin {
  position: relative;
  width: calc(25px * var(--s));
  height: calc(25px * var(--s));
  border-radius: 50%;
  background: radial-gradient(circle at 32% 28%, #fff9db, #fbbf24 48%, #b45309 100%);
  border: calc(2px * var(--s)) solid #fde68a;
  box-shadow: 0 0 calc(12px * var(--s)) rgb(251 191 36 / 60%), inset 0 0 calc(5px * var(--s)) rgb(146 64 14 / 55%);
  color: #92400e;
  font-family: Georgia, 'Times New Roman', serif;
  font-size: calc(12px * var(--s));
  font-weight: 900;
  line-height: 1;
  text-shadow: 0 1px 0 rgb(255 247 214 / 65%);
}
.fall-piece.coin::before {
  content: '';
  position: absolute;
  inset: 16%;
  border-radius: 50%;
  border: 1px dashed rgb(146 64 14 / 45%);
}
.fall-piece.note {
  position: relative;
  width: calc(42px * var(--s));
  height: calc(23px * var(--s));
  border-radius: calc(3px * var(--s));
  background: linear-gradient(135deg, #fecaca, #fda4af 48%, #fecdd3);
  border: 1px solid #fbbf24;
  box-shadow: 0 0 calc(10px * var(--s)) rgb(251 113 133 / 42%), inset 0 0 calc(6px * var(--s)) rgb(185 28 28 / 14%);
  color: #991b1b;
  font-family: var(--font-number);
  font-size: calc(8px * var(--s));
  font-weight: 800;
  line-height: 1;
  letter-spacing: 0.02em;
}
.fall-piece.note i {
  position: absolute;
  left: 12%;
  top: 18%;
  width: 24%;
  height: 64%;
  border-radius: 50%;
  border: 1px solid rgb(185 28 28 / 32%);
  background: radial-gradient(circle at 50% 50%, rgb(220 38 38 / 22%), transparent 66%);
}
.fall-piece.note b { position: relative; z-index: 1; }

@keyframes spin-slow { to { transform: translate(-50%, -50%) rotate(360deg); } }
@keyframes radar-spin { to { transform: rotate(360deg); } }
@keyframes hud-blink { 0%, 100% { opacity: 0.35; } 50% { opacity: 1; } }
@keyframes matrix-pulse { 0%, 100% { opacity: 0.4; } 50% { opacity: 1; } }
@keyframes chip-float { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-8px); } }
@keyframes lantern-sway { from { transform: rotate(-2.2deg); } to { transform: rotate(2.2deg); } }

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
@media (max-width: 1080px) {
  .hud-side { width: clamp(130px, 13vw, 160px); opacity: 0.55; }
  .couplet-left { left: 14px; }
  .couplet-right { right: 14px; }
  .lantern-left { left: 10vw; }
  .lantern-right { right: 10vw; }
}
@media (max-width: 900px) {
  .hud-side,
  .hud-rings,
  .hud-bottom,
  .couplet,
  .lantern { display: none; }
}
@media (prefers-reduced-motion: reduce) {
  .hero-title, .spark, .gift-img, .pill-sheen { animation: none; }
  .radar-sweep, .hud-rings .hr, .festive-rays, .lantern, .holo-chip,
  .matrix i.on, .blip, .hud-head i, .hud-status i { animation: none; }
  .fall-star, .fall-piece { display: none; }
}
</style>

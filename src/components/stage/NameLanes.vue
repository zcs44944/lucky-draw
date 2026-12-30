<script setup lang="ts">
import { computed } from 'vue'
import { useTheme } from '@/composables/useTheme'

const props = defineProps<{ names: string[]; frozen?: boolean }>()
const theme = useTheme()

const LANES = 8
const lanes = computed(() =>
  Array.from({ length: LANES }, (_, i) => ({
    index: i,
    duration: `${1.15 + (i % 4) * 0.22}s`,
    delay: `-${(i * 0.27) % 1.6}s`,
    items: Array.from({ length: 10 }, (_, j) => props.names[(i * 3 + j) % Math.max(1, props.names.length)] ?? '···'),
  })),
)
</script>

<template>
  <div class="lanes" :class="[`theme-${theme.current.value}`, { frozen }]">
    <div v-for="lane in lanes" :key="lane.index" class="lane">
      <div class="lane-tag">Q{{ String(lane.index + 1).padStart(2, '0') }}</div>
      <div class="lane-window">
        <div class="lane-track" :style="{ animationDuration: lane.duration, animationDelay: lane.delay }">
          <div v-for="(name, j) in [...lane.items, ...lane.items]" :key="j" class="lane-item">{{ name }}</div>
        </div>
      </div>
    </div>
    <div class="focus-line"></div>
  </div>
</template>

<style scoped>
.lanes {
  position: relative;
  display: grid;
  grid-template-columns: repeat(8, minmax(0, 1fr));
  gap: 10px;
  width: 100%;
  height: min(46vh, 440px);
  padding: 12px;
  border-radius: 18px;
  border: 1px solid var(--lane-border);
  background: var(--lane-bg);
  backdrop-filter: blur(8px);
  overflow: hidden;
}
.lane { position: relative; display: flex; flex-direction: column; min-width: 0; }
.lane-tag {
  font-family: var(--font-number);
  font-size: 0.62rem;
  letter-spacing: 0.16em;
  color: var(--color-text-muted);
  text-align: center;
  padding-bottom: 6px;
}
.lane-window {
  position: relative;
  flex: 1;
  overflow: hidden;
  mask-image: linear-gradient(transparent, black 18%, black 82%, transparent);
}
.lane-track {
  display: flex;
  flex-direction: column;
  animation-name: lane-scroll;
  animation-timing-function: linear;
  animation-iteration-count: infinite;
  will-change: transform;
}
.lane-item {
  height: 44px;
  display: grid;
  place-items: center;
  font-size: clamp(0.9rem, 1.5vw, 1.25rem);
  font-weight: 700;
  letter-spacing: 0.06em;
  color: var(--color-text);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.theme-tech .lane-item { color: color-mix(in oklch, var(--color-accent), white 25%); text-shadow: 0 0 12px color-mix(in oklch, var(--color-accent), transparent 45%); }
.theme-festive .lane-item { color: #fef3c7; text-shadow: 0 0 14px rgb(251 191 36 / 35%); }
.theme-minimal .lane { border-right: 1px solid var(--color-border); }
.theme-minimal .lane-item { color: var(--color-text); }
.focus-line {
  position: absolute;
  left: 12px;
  right: 12px;
  top: 54%;
  height: 44px;
  border-top: 1px solid color-mix(in oklch, var(--color-accent), transparent 45%);
  border-bottom: 1px solid color-mix(in oklch, var(--color-accent), transparent 45%);
  background: color-mix(in oklch, var(--color-accent), transparent 92%);
  pointer-events: none;
}
.frozen .lane-track { animation-play-state: paused; }
.frozen .lane-window { opacity: 0.28; }
.frozen .focus-line { border-color: var(--color-accent); background: color-mix(in oklch, var(--color-accent), transparent 78%); }
@keyframes lane-scroll { from { transform: translateY(0); } to { transform: translateY(-50%); } }
@container (max-width: 700px) {
  .lanes { grid-template-columns: repeat(4, minmax(0, 1fr)); }
}
</style>

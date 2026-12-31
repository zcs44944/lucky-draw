<script setup lang="ts">
import { computed } from 'vue'

const props = withDefaults(defineProps<{ count?: number; wide?: boolean }>(), {
  count: 26,
  wide: false,
})

const seed = (i: number): number => {
  const x = Math.sin(i * 12.9898 + 78.233) * 43758.5453
  return x - Math.floor(x)
}

const palette = ['var(--color-accent)', 'var(--color-primary)', '#fde047', '#fb7185', '#ffffff']

const pieces = computed(() =>
  Array.from({ length: props.count }, (_, i) => {
    const r1 = seed(i + 1)
    const r2 = seed(i + 61)
    const r3 = seed(i + 121)
    const r4 = seed(i + 181)
    const angle = (i / props.count) * Math.PI * 2 + (r1 - 0.5) * 0.9
    const dist = (props.wide ? 260 : 130) + r2 * (props.wide ? 300 : 170)
    const w = 5 + r3 * 7
    const h = r4 > 0.55 ? w * (1.6 + r2) : w
    return {
      style: {
        '--dx': `${(Math.cos(angle) * dist).toFixed(1)}px`,
        '--dy': `${(Math.sin(angle) * dist * 0.78 + 60 + r2 * 90).toFixed(1)}px`,
        '--rot': `${Math.round(r1 * 760 - 380)}deg`,
        '--w': `${w.toFixed(1)}px`,
        '--h': `${h.toFixed(1)}px`,
        '--c': palette[i % palette.length],
        '--delay': `${(r3 * 0.18).toFixed(2)}s`,
        '--dur': `${(0.95 + r4 * 0.8).toFixed(2)}s`,
        '--radius': r4 > 0.7 ? '50%' : r1 > 0.5 ? '2px' : '1px',
      } as Record<string, string>,
    }
  }),
)
</script>

<template>
  <div class="confetti" aria-hidden="true">
    <i v-for="(p, i) in pieces" :key="i" :style="p.style"></i>
  </div>
</template>

<style scoped>
.confetti {
  position: absolute;
  inset: 0;
  overflow: hidden;
  pointer-events: none;
  z-index: 3;
}
.confetti i {
  position: absolute;
  left: 50%;
  top: 46%;
  width: var(--w);
  height: var(--h);
  border-radius: var(--radius);
  background: var(--c);
  opacity: 0;
  box-shadow: 0 0 8px color-mix(in oklch, var(--color-accent), transparent 50%);
  animation: confetti-fly var(--dur) cubic-bezier(0.15, 0.72, 0.32, 1) var(--delay) forwards;
  will-change: transform, opacity;
}
@keyframes confetti-fly {
  0% {
    opacity: 0;
    transform: translate(-50%, -50%) scale(0.2) rotate(0deg);
  }
  12% {
    opacity: 1;
  }
  68% {
    opacity: 0.95;
  }
  100% {
    opacity: 0;
    transform: translate(calc(-50% + var(--dx)), calc(-50% + var(--dy))) scale(0.82) rotate(var(--rot));
  }
}
@media (prefers-reduced-motion: reduce) {
  .confetti { display: none; }
}
</style>

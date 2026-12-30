<script setup lang="ts">
import { computed } from 'vue'
import { randomInt } from '@/composables/useRandom'

defineProps<{ active: boolean }>()

const particles = computed(() =>
  Array.from({ length: 24 }, (_, i) => ({
    id: i,
    x: randomInt(100) - 50,
    y: randomInt(100) - 50,
    delay: randomInt(12) * 40,
    color: i % 3 === 0 ? 'var(--color-accent)' : i % 3 === 1 ? 'var(--color-primary)' : '#fff',
    size: 5 + randomInt(7),
  })),
)
</script>

<template>
  <div v-if="active" class="particles" aria-hidden="true">
    <span
      v-for="p in particles"
      :key="p.id"
      class="particle"
      :style="{
        '--x': `${p.x}px`,
        '--y': `${p.y}px`,
        '--delay': `${p.delay}ms`,
        background: p.color,
        width: `${p.size}px`,
        height: `${p.size}px`,
      }"
    />
  </div>
</template>

<style scoped>
.particles {
  position: absolute;
  inset: 0;
  pointer-events: none;
  overflow: hidden;
  display: grid;
  place-items: center;
}
.particle {
  position: absolute;
  border-radius: 50%;
  opacity: 0;
  animation: burst 1100ms cubic-bezier(0.2, 0.8, 0.2, 1) var(--delay) both;
}
@keyframes burst {
  0% { opacity: 1; transform: translate3d(0, 0, 0) scale(0.4); }
  100% { opacity: 0; transform: translate3d(var(--x), var(--y), 0) scale(1.2); }
}
</style>

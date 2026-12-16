<script setup>
import { computed } from 'vue'
import { UI } from '@/lib/uiGlyphs'

/**
 * A UI glyph (v8): one of the icon set's 15×15 pixel masks (or a small glyph
 * drawn on the same grid), filled with currentColor — so the tab bar, a button
 * or a link colours it with CSS. One art pixel is 1.5 pt, like every pixel in
 * the app, always (v8.0: no smaller pixels). Where the room is small, `tight`
 * drops the empty rows and columns around the drawing, so the glyph takes
 * only the room it is drawn in, at the same pixel size.
 */
const PX = 1.5
const props = defineProps({
  name: { type: String, required: true },
  tight: { type: Boolean, default: false }
})
const g = computed(() => UI[props.name] || UI.dot)
/** the drawn box [x, y, w, h] of a glyph's runs (M x y h n …), or its whole grid */
const box = computed(() => {
  const { w, h, d, l } = g.value
  if (!props.tight) return [0, 0, w, h]
  let x0 = w; let y0 = h; let x1 = 0; let y1 = 0
  for (const m of `${d}${l || ''}`.matchAll(/M(\d+) (\d+)h(\d+)/g)) {
    const x = +m[1]; const y = +m[2]; const n = +m[3]
    x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x + n); y1 = Math.max(y1, y + 1)
  }
  return x1 > x0 ? [x0, y0, x1 - x0, y1 - y0] : [0, 0, w, h]
})
const size = computed(() => ({ width: `${box.value[2] * PX}px`, height: `${box.value[3] * PX}px` }))
</script>

<template>
  <svg class="uii" :viewBox="box.join(' ')" :style="size" shape-rendering="crispEdges" aria-hidden="true" focusable="false">
    <path :d="g.d" style="fill: currentColor; stroke: none" />
    <path v-if="g.l" :d="g.l" style="fill: currentColor; fill-opacity: 0.76; stroke: none" />
  </svg>
</template>

<style scoped>
.uii { display: block; flex-shrink: 0; overflow: visible; }
</style>

<script setup>
/** ▶ and ‖ on the icon set's grid: one art pixel is 1.5 pt, always (UiIcon.vue). */
defineProps({ busy: { type: Boolean, default: false }, small: { type: Boolean, default: false } })
const triangle = (rows, k) => Array.from({ length: rows }, (_, y) => `M0 ${y}h${Math.round((rows / 2 - Math.abs(y - (rows - 1) / 2)) * k)}v1H0z`).join('')
const BIG = { play: [17, 19, triangle(19, 1.7)], pause: [14, 17, 'M0 0h5v17H0zM9 0h5v17H9z'] }
const SMALL = { play: [9, 11, triangle(11, 1.6)], pause: [8, 10, 'M0 0h3v10H0zM5 0h3v10H5z'] }
</script>

<template>
  <svg
    v-for="[w, h, d] in [(small ? SMALL : BIG)[busy ? 'pause' : 'play']]" :key="d"
    :viewBox="`0 0 ${w} ${h}`" :width="w * 1.5" :height="h * 1.5" :style="{ marginLeft: busy ? 0 : small ? '3px' : '6px' }"
    fill="currentColor" shape-rendering="crispEdges" aria-hidden="true"
  ><path :d="d" /></svg>
</template>
